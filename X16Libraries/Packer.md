---
layout: page
title: Packer
permalink: /x16libraries/packer
description: Pack your data files into one compressed bundle as your program builds, and unpack it from the SD card into VRAM and banked RAM with one jsr.
---
# Packer

Packer compresses your data files into one bundle as your program builds. It then writes the code to unpack the bundle from the SD card straight into VRAM and banked RAM. So loading a level's graphics and music is one file and one `jsr`.

It brings the other libraries together: [Fastdos](/x16libraries/fastdos) reads the bundle a sector at a time, and [Lz4](/x16libraries/lz4) decompresses it as it goes.

## How to set it up

Packer needs Lz4 and Fastdos built to read from the SD card:

{% include generated/x16libraries-packer-setup.html %}

`ToVram()` and `ToRam()` are only needed if the bundle has parts going there. Don't unpack anything to Fastdos's RAM bank.

## How to make a bundle

These are C# calls, made in your `.bmasm` file as it builds:

{% include generated/x16libraries-packer-bundle.html %}

| Name | Description |
| ---- | ----------- |
| `Packer.Creating(filename)` | Starts a bundle, to be written to `filename`. |
| `ToVram(fileName, destinationAddress)` | Adds a file, to unpack to VRAM at the 17 bit address. The address defaults to `0x00000`. |
| `ToVram(name, data, destinationAddress)` | Adds a `byte[]`, to unpack to VRAM. |
| `ToBankedRam(fileName, bank, destinationAddress)` | Adds a file, to unpack to banked RAM from `bank`. The address in the first bank defaults to `0xa000`. |
| `ToBankedRam(name, data, bank, destinationAddress)` | Adds bytes, to unpack to banked RAM. |
| `Write()` | Compresses each part with LZ4 at its highest level, and writes the bundle. |
| `PackedLength(name)` | Returns a part's compressed size. For banked RAM, it's the first bank's part. |

Banked RAM data is split across as many banks as it needs, each bank compressed on its own. `Write()` prints the size of each part and the total:

```text
Packed vramtest:0 - 20,000 bytes -> 8,129 bytes. 40.6%
Packed AUDIO.BIN:2 - 8,192 bytes -> 1,775 bytes. 21.7%
Total 58,761 bytes -> 16,924 bytes. 28.8%
```

The bundle has no header. The sizes and destinations are built into the unpack code instead, so the data file only works with the program it was built with, and both need rebuilding when a file changes.

## How to unpack it

`Packer.GenerateUnpack` writes `Packer:unpack`, a proc that ends in `rts`. Put it away from your main code, then open the bundle with Fastdos and `jsr` to it:

{% include generated/x16libraries-packer-unpack.html %}

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `bundle` | `PackedBundle` | No | The bundle from `Write()`. |
| `prefix` | `string` | Yes | Added to the proc's name, eg `Packer:unpackLevel1`, so more than one bundle can be unpacked in the same program. |
| `packNumber` | `int` | Yes | Not used yet. |
| `callBack` | `string` | Yes | A label to call after each sector is read. |

### Packer:unpack

Unpacks the whole bundle. Its name has the `prefix` added, if one was given.

| | |
| - | - |
| **Input** | The bundle is open with `FastDos:open_file`, and `FastDos:wait_for_data` has returned. |
| **Output** | Every part unpacked. |
| **Changes** | `.A`, `.X`, `.Y`, `RAM_BANK`.<br>VERA's `ADDR0`, `ADDR1` and `CTRL`, if anything goes to VRAM. |

## How to do something while it loads

Give `GenerateUnpack` a callback, and it's called with `jsr` after each 512 byte sector is read. It's handy for keeping music playing during a long load:

{% include generated/x16libraries-packer-callback.html %}

| | |
| - | - |
| **Must keep** | `RAM_BANK`, VERA's `ADDR0`, and `ADDRSEL` at 0. |
| **Can change** | `.A`, `.X`, `.Y`. |

The callback mustn't use the SD card.

## Example

The repository's [LibraryDev/Packer](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/LibraryDev/Packer) project packs a test pattern into VRAM and a ZSM file into banked RAM, then unpacks them. You can check the result against the source files in the debugger.

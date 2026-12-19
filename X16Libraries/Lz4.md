---
layout: page
title: Lz4
permalink: /x16libraries/lz4
description: An LZ4 decompressor for the X16, reading from RAM or the SD card and writing to RAM or VRAM, a step at a time.
---
# Lz4

An LZ4 decompressor for the X16. It reads compressed data from RAM or the SD card, and writes to RAM or VRAM.

It decompresses in steps, a set number of compressed bytes at a time. This is what lets it work straight from the SD card, one sector at a time, with [Fastdos](/x16libraries/fastdos). [Packer](/x16libraries/packer) does that for you.

## How to make the compressed data

The data is in the LZ4 block format, as made by `LZ4Codec.Encode` in the [K4os.Compression.LZ4](https://www.nuget.org/packages/K4os.Compression.LZ4) package. You can use it in your `.bmasm` file as it builds:

{% include generated/x16libraries-lz4-compress.html %}

## How to build the decompressor

{% include generated/x16libraries-lz4-build.html %}

| Name | Description |
| ---- | ----------- |
| `FromRam(label)` | Read the compressed data from RAM, starting at `label`. |
| `FromSpi()` | Read the compressed data from `SPI_DATA`, ie the SD card. |
| `ToRam()` | Include the code to write to RAM. |
| `ToVram()` | Include the code to write to VRAM. |
| `WithReadLength(length)` | Read `length` compressed bytes per `decompress` call. |
| `WithReadLengthXY()` | Pass the number of compressed bytes to read to each `decompress` call in `.YYXX`. |
| `WithDebugging()` | Clear some values that aren't needed, to make debugging easier. |

Use one of `FromRam` or `FromSpi`, one of `WithReadLength` or `WithReadLengthXY`, and at least one of `ToRam` or `ToVram`.

`Create()...Build()` must be called, or the build stops with an error. The code goes after your program's code, unless you place it yourself with `place Lz4.code`. It uses 6 bytes of the ZP and 10 bytes in the `Bss` segment.

## How to decompress

Set where the output goes, then call `decompress_init` and `decompress`:

{% include generated/x16libraries-lz4.html %}

The routines are in the *Lz4* scope.

### Lz4:decompress_init

Starts a new decompression.

| | |
| - | - |
| **Input** | `.YYXX`: the length of the compressed data, in bytes. |
| **Output** | None. |
| **Changes** | `.A`, with `FromRam`. |

With `FromRam`, it also sets the read position back to the start of the data.

### Lz4:decompress

Decompresses until it has read the read length's worth of compressed bytes, or reaches the end of the data.

| | |
| - | - |
| **Input** | `.YYXX`: the number of compressed bytes to read, with `WithReadLengthXY`.<br>Carry, with `WithReadLength`: clear to read a new batch of bytes, set to carry on with the bytes left in the current batch. |
| **Output** | Carry clear: the bytes ran out, so call it again for more.<br>Carry set: the data is all decompressed. |
| **Changes** | `.A`, `.X`, `.Y`.<br>Writing to VRAM: VERA's `ADDR0` and `ADDR1`, and `CTRL` is left at 0. |

Carrying on with the current batch is for when one decompression finishes part way through an SD card sector, and the next starts with the rest of that sector.

## How to set the destination

These are C# calls that write the code to set where the output goes:

{% include generated/x16libraries-lz4-destination.html %}

Call `ChangeToRam` or `ChangeToVram` before the first `decompress`, even when only one is built in. After that, `ToRam` and `ToVram` just move the address.

### Lz4.ChangeToRam(address)

Switches the output to RAM, and sets the address to write to.

| | |
| - | - |
| **Input** | `address`: the RAM address to write to, a number or a label. |
| **Changes** | `.A`. |

Needs the code built with `ToRam()`. The output is written in a straight line from `address`. It doesn't move on to the next RAM bank, so split data for banked RAM into 8K parts, and set `RAM_BANK` yourself.

### Lz4.ToRam(address)

Sets the RAM address to write to, without switching the output to RAM. Use it once `ChangeToRam` has been used.

| | |
| - | - |
| **Input** | `address`: the RAM address to write to. |
| **Changes** | `.A`. |

### Lz4.ChangeToVram(address)

Switches the output to VRAM, and sets the address to write to.

| | |
| - | - |
| **Input** | `address`: the VRAM address to write to, 17 bit. |
| **Changes** | `.A`, VERA's `ADDR0`. |

Needs the code built with `ToVram()`. The output is written through data port 0 with an increment of 1. `ADDRSEL` must be 0, as it sets the address through `ADDRx`.

### Lz4.ToVram(address)

Sets the VRAM address to write to, without switching the output to VRAM. Use it once `ChangeToVram` has been used.

| | |
| - | - |
| **Input** | `address`: the VRAM address to write to, 17 bit. |
| **Changes** | `.A`, VERA's `ADDR0`. |

As with `ChangeToVram`, `ADDRSEL` must be 0.

## Example

The repository's [LibraryDev/lz4](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/LibraryDev/lz4) project compresses a string as it builds, then decompresses it to RAM at `$1000`.

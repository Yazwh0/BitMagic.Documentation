---
layout: page
title: X16 Libraries
permalink: /x16libraries
description: Ready-made bmasm libraries for the X16, for ZSM music, LZ4 decompression, fast SD card reads and packing data files.
---
# X16 Libraries

These are libraries I've written for my own X16 programs, and they're free to use in yours. They're plain `.bmasm` [libraries](/templateengine/libraries), so you import them and they build with the rest of your program.

The source is on [GitHub](https://github.com/Yazwh0/BitMagic.X16.Libraries), under the MIT licence. Each library has a README there with the full reference: every routine, what it takes, what it returns and what it changes.

| Library | Description |
| ------- | ----------- |
| [ZsmPlayer](#play-zsm-music-with-zsmplayer) | Small, fast ZSM music players: Tiny for standard ZSM files, Tinier for a compressed format with PCM. |
| [Lz4](#decompress-data-with-lz4) | LZ4 decompression to RAM or VRAM, reading from RAM or the SD card. |
| [Fastdos](#read-files-quickly-with-fastdos) | Fast file reading from the SD card, a sector at a time. |
| [Packer](#bundle-your-data-with-packer) | Packs files into one compressed data file while you build, and unpacks it into VRAM and banked RAM. |
| [ZsmCompress](#compress-zsm-files) | Command line tool for the compressed ZSM files that Tinier plays. |

## How to use them

Clone the [repository](https://github.com/Yazwh0/BitMagic.X16.Libraries) and `import` the library from it. Each library is set up with a `Create()...Build()` call, and only the code for the options you pick is written, so you don't pay for features you don't use:

{% include generated/x16libraries-import.html %}

The code goes after your program's code, unless you put it somewhere with `place`, eg `place Lz4.code`. Each library's routines are in its own scope, such as `Lz4:decompress`.

The repository's `LibraryDev` folder has a test project for each library, which is a good place to see one working.

## Play ZSM music with ZsmPlayer

There are two players, both built to be as small and fast as possible:

- **Tiny** (`zsmtiny.bmasm`) plays a standard ZSM file, as it is. It can skip over PCM, but not play it.
- **Tinier** (`zsmtinier.bmasm`) plays a compressed form of ZSM made by [ZsmCompress](#compress-zsm-files). It also plays PCM.

Load the track into banked RAM at `$a000`, call `init_player`, then call `tick` once a frame:

{% include generated/x16libraries-zsmplayer.html %}

| Name | Player | Description |
| ---- | ------ | ----------- |
| `WithPsg()` | Both | Play PSG writes. |
| `WithYm()` | Both | Play YM writes. |
| `WithExtCommands()` | Tiny | Skip over the extended commands, including PCM. |
| `WithPcm()` | Tinier | Play PCM. Needs `UseZp()`. |
| `UseZp()` | Both | Keep the player's pointers in the ZP, for smaller and faster code. |
| `UseRamBank(bank)` | Both | Build the track's RAM bank into the code. Without it, the bank when `init_player` is called is used. |

Leave out anything your tracks don't use: in its smallest form, Tiny is around 126 bytes. Note that a track using a feature that isn't built in will crash the player.

At the end of a track, both players start again from the beginning. They don't use the ZSM loop point yet.

The [ZsmPlayer README](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/Libraries/ZsmPlayer) has the full reference, including the code sizes for each option.

### Compress ZSM files

ZsmCompress turns a ZSM file into the format Tinier plays. Each line of the track is stored once, then a list says the order to play them in. The address of each line is stored in the data, so the bank and address you compress for must match where you load it.

It's simplest to compress the track as part of your build, by including `ZsmCompress.cs` from the repository:

{% include generated/x16libraries-zsmcompress.html %}

For a track with PCM, `instrumentCode` is the code that plays each instrument, and goes in the *ZsmPlayer* scope after the player.

There's also a command line version, which can be installed as a .NET tool. It doesn't make the instrument code, so use it for tracks without PCM:

```text
zsmcompress -i SONG.ZSM -o SONG.BIN -b 2 -a 0xa000
```

| Argument | Description |
| -------- | ----------- |
| `-i`, `--input` | The ZSM file to compress. |
| `-o`, `--output` | The file to write. |
| `-b`, `--bank` | The RAM bank it will be loaded into. Default 1. |
| `-a`, `--address` | The address it will be loaded at. Default `0xa000`. |

The [ZsmCompress README](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/Apps/ZsmCompress) has how to install it.

## Decompress data with Lz4

An LZ4 decompressor that reads from RAM or the SD card, and writes to RAM or VRAM. It decompresses in steps, a set number of compressed bytes at a time, which is what lets it work straight from the SD card a sector at a time.

The data is LZ4 block format. You can compress it while you build with the [K4os.Compression.LZ4](https://www.nuget.org/packages/K4os.Compression.LZ4) package, using `LZ4Codec.Encode`.

{% include generated/x16libraries-lz4.html %}

| Name | Description |
| ---- | ----------- |
| `FromRam(label)` | Read the compressed data from RAM, starting at `label`. |
| `FromSpi()` | Read the compressed data from `SPI_DATA`, ie the SD card. |
| `ToRam()` | Include the code to write to RAM. |
| `ToVram()` | Include the code to write to VRAM. |
| `WithReadLength(length)` | Read `length` compressed bytes per `decompress` call. |
| `WithReadLengthXY()` | Pass the number of compressed bytes to read in `.YYXX` instead. |

Call `Lz4.ChangeToRam()` or `Lz4.ChangeToVram()` before the first `decompress`, even when only one is built in. RAM output doesn't move on to the next RAM bank by itself, so split anything bigger than a bank (or use Packer, which does it for you).

The [Lz4 README](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/Libraries/Lz4) has the full reference.

## Read files quickly with Fastdos

Fastdos reads files from the SD card by talking to it directly over SPI, rather than through the kernal. It reads the FAT32 file system itself and hands you each 512 byte sector straight from `SPI_DATA`, so you can process the data as it arrives.

{% include generated/x16libraries-fastdos.html %}

Fastdos keeps its data in a RAM bank of its own, set with `FastDos.Create().WithRamBank(bank).Build()` (bank 2 by default). `RAM_BANK` must be that bank when you call it. It finds the card with the kernal in `initialise`, so don't use the kernal's disk routines while a file is being read.

The [Fastdos README](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/Libraries/Fastdos) has the full reference.

## Bundle your data with Packer

Packer brings the other libraries together. While your program builds, it compresses your data files into one bundle. It then writes the code to unpack the bundle from the SD card straight into VRAM and banked RAM. So loading a level's graphics and music is one file and one `jsr`.

{% include generated/x16libraries-packer.html %}

Banked RAM data is split across as many banks as it needs. The bundle has no header, as the sizes and destinations are built into the unpack code, so the data file only works with the program it was built with.

`GenerateUnpack` can also be given a callback, called after each sector is read. That's handy for keeping music playing during a long load.

The [Packer README](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/Libraries/Packer) has the full reference.

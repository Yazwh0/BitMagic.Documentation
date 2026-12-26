---
layout: home
title: X16 Libraries
permalink: /x16libraries
description: Ready-made bmasm libraries for the X16, for ZSM music, LZ4 decompression, fast SD card reads and packing data files.
---
# X16 Libraries

These are libraries I've written for my own X16 programs, and they're free to use in yours. They're plain `.bmasm` [libraries](/templateengine/libraries), so you import them and they build with the rest of your program.

The source is on [GitHub](https://github.com/Yazwh0/BitMagic.X16.Libraries), under the MIT licence.

| Library | Description |
| ------- | ----------- |
| [ZsmPlayer](/x16libraries/zsmplayer) | Small, fast ZSM music players: Tiny for standard ZSM files, Tinier for a compressed format with PCM. Includes ZsmCompress, which makes Tinier's files. |
| [Lz4](/x16libraries/lz4) | LZ4 decompression to RAM or VRAM, reading from RAM or the SD card. |
| [Fastdos](/x16libraries/fastdos) | Fast file reading from the SD card, a sector at a time. |
| [Packer](/x16libraries/packer) | Packs files into one compressed data file while you build, and unpacks it into VRAM and banked RAM. Uses Lz4 and Fastdos. |

They can be used from ca65 and cc65 projects too, by exporting them with [bmca65](/ca65/export). [Using an Exported Library](/ca65/using-an-export) works through Lz4.

## How to use them

Clone the [repository](https://github.com/Yazwh0/BitMagic.X16.Libraries) and `import` the library from it. Each library is set up with a `Create()...Build()` call, and only the code for the options you pick is written, so you don't pay for features you don't use:

{% include generated/x16libraries-import.html %}

The code goes after your program's code, unless you put it somewhere with `place`, eg `place Lz4.code`. Each library's routines are in its own scope, such as `Lz4:decompress`.

Each library's page lists its routines with what they take, what they return and what they change.

## Test projects

The repository's `LibraryDev` folder has a test project for each library, which is a good place to see one working:

| Project | Tests |
| ------- | ----- |
| `LibraryDev/ZsmPlayer` | Both ZSM players, playing a track with PCM. |
| `LibraryDev/lz4` | Decompressing from RAM to RAM. |
| `LibraryDev/Packer` | Packing a bundle, then unpacking it from the SD card with Fastdos and Lz4. |

Open the folder in VSCode and run it from Run and Debug. Each has a README saying what to look for.

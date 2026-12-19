---
layout: page
title: ZsmPlayer
permalink: /x16libraries/zsmplayer
description: Small, fast ZSM music players for the X16, built for just the features your tracks use, and ZsmCompress for Tinier's compressed tracks.
---
# ZsmPlayer

Two ZSM music players, both built to be as small and fast as possible. The player is generated for the features your tracks use, so a PSG only track gets a PSG only player: in its smallest form Tiny is around 126 bytes.

| Player | File | Plays |
| ------ | ---- | ----- |
| Tiny | `zsmtiny.bmasm` | A standard ZSM file, as it is. It can skip over PCM, but not play it. |
| Tinier | `zsmtinier.bmasm` | A compressed form of ZSM made by [ZsmCompress](#compress-a-track-for-tinier). It also plays PCM. |

The two players are set up and called the same way, but their tracks aren't interchangeable.

## How to build the player

Import the player you want, then say what your tracks use:

{% include generated/x16libraries-zsmplayer-build.html %}

| Name | Player | Description |
| ---- | ------ | ----------- |
| `WithPsg()` | Both | Play PSG writes. |
| `WithYm()` | Both | Play YM writes. |
| `WithExtCommands()` | Tiny | Skip over the extended commands, including PCM. |
| `WithPcm()` | Tinier | Play PCM. Needs `UseZp()`. |
| `UseZp()` | Both | Keep the player's pointers in the ZP, for smaller and faster code. 2 bytes for Tiny, 4 for Tinier and 8 for Tinier with PCM. |
| `UseRamBank(bank)` | Both | Build the track's RAM bank into the code, saving a few cycles. Without it, the bank when `init_player` is called is used. |

Leave out anything your tracks don't use. Note that a track using a feature that isn't built in will crash the player.

The `Create()...Build()` call can go anywhere in your main file. If you don't call it, the player is built for PSG and YM tracks.

The player's code goes after your program's code, unless you place it yourself, eg to put it in a particular segment:

{% include generated/x16libraries-zsmplayer-place.html %}

## How to play a track

Load the track into banked RAM at `$a000`, call `init_player`, then call `tick` once a frame:

{% include generated/x16libraries-zsmplayer.html %}

The routines are in the *ZsmPlayer* scope.

### ZsmPlayer:init_player

Sets the player to the start of the track. Call it once the track is loaded, before the first `tick`, and again to restart the track.

| | |
| - | - |
| **Input** | `RAM_BANK`: the bank the track starts in, if `UseRamBank` wasn't set. |
| **Output** | None. |
| **Changes** | `.A`. |

The track must start at `$a000` in its bank: a ZSM file for Tiny, or ZsmCompress's output for Tinier.

### ZsmPlayer:tick

Plays the next line of the track. Call it once a frame, eg after waiting for VSYNC, for 60 fps playback.

| | |
| - | - |
| **Input** | None. |
| **Output** | None. |
| **Changes** | `.A`, `.X`, `.Y`, `RAM_BANK`.<br>With PCM: VERA's `AUDIO_CTRL`, `AUDIO_RATE` and the PCM FIFO. |

- PSG writes go through VERA's data port 0. `ADDR0` is saved and put back, but `ADDRSEL` must be 0 when `tick` is called.
- YM writes wait for the YM to be ready, so a line with a lot of YM writes takes longer.
- With PCM, `tick` also feeds VERA's PCM FIFO, so call it every frame or the sound breaks up.
- At the end of the track it starts again from the beginning. The ZSM loop point isn't used yet.

## Compress a track for Tinier

ZsmCompress turns a ZSM file into the format Tinier plays. Each line of the track is stored once, then a list says the order to play them in.

The address of each line is stored in the data, so the bank and address you compress for must match where you load it, and the bank the player is built for.

### In your build

It's simplest to compress the track as your program builds, by including `ZsmCompress.cs` from the repository:

{% include generated/x16libraries-zsmcompress.html %}

`Compress` returns the compressed track, and these:

| Name | Type | Description |
| ---- | ---- | ----------- |
| `dictionarySize` | `int` | The size of the stored lines, in bytes. |
| `dataSize` | `int` | The size of the play order, in bytes. |
| `pcmSize` | `int` | The size of the PCM samples, in bytes. |
| `instrumentCode` | `string` | For a track with PCM, the code that plays each instrument. |

For a track with PCM, write `instrumentCode` into the *ZsmPlayer* scope after the player, as above.

### From the command line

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

To install it, from the repository's `Apps/ZsmCompress` folder (it needs the .NET 10 SDK):

```text
dotnet pack -c Release
dotnet tool install --global --add-source ./nupkg ZsmCompress
```

## Code size

The size in bytes of each player, and how each option changes it. The base size is with PSG only and no RAM bank set.

| Player | Base | ZP | RAM bank | YM | Ext | Smallest | Largest |
| ------ | ---- | -- | -------- | -- | --- | -------- | ------- |
| Tinier | 198 | -18 | -17 | +30 | +34 | 163 | 262 |
| Tiny | 143 | 0 | -17 | +30 | +34 | 126 | 241 |

To see the code a set of options makes, set `saveGeneratedBmasm` to true in your [project file](/debugger/projectfile) and look at the generated `.bmasm`.

## Example

The repository's [LibraryDev/ZsmPlayer](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/LibraryDev/ZsmPlayer) project plays a track with both players. Pick **Tiny** or **Tinier (PCM)** in Run and Debug. The border is white while `tick` runs, so you can see how much of the frame the player takes.

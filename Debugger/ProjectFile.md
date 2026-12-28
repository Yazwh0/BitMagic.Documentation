---
title: Project File
layout: page
permalink: /debugger/projectfile
description: "The project.json that controls a debug launch: source, ROM, symbols, SD card and compile options."
---

# Project File

A project file is the easiest way to control a debug session. It is a JSON file; the VSCode extension ships a JSON schema for it, so you get completion and validation while editing. `//` line comments are allowed.

Property names are `camelCase`. An empty `{}` is valid and boots to the BASIC prompt.

## Editing with the settings page

If you'd rather not edit the JSON by hand, the extension has a settings page for `project.json`, much like VSCode's own settings editor. Every setting is listed with its description and default, grouped by what it's for, so it's also a good way to find out what a project can do.

To open it:

- Click **Open Project Settings** at the top of `project.json`, or the gear in the editor's title bar.
- Right-click `project.json` in the explorer and choose **Open Project Settings**.
- Run **BitMagic: Open Project Settings** from the command palette. If the workspace has more than one `project.json`, it asks which.
- Click **Project Settings** in the BitMagic sidebar.

**Open JSON**, or the `{}` in the title bar, takes you back to the text.

How it works:

- It edits the file itself, so undo, saving and source control work as normal, and you can have the JSON open alongside it.
- Only settings that differ from their default are written. Set one back to its default, or click its reset button, and it's taken out of the file. A section left empty, such as `compileOptions`, goes too.
- Comments, formatting and anything the page doesn't know about are kept as they are.
- Settings that are in the file have a bar down the left. **Only show settings in the file** hides the rest, and the search box filters by name, description or value.
- File and folder settings have a browse button. The path is written relative to `basePath`, or the workspace folder if that isn't set.
- Number fields take `$c000`, `0xc000`, `%1010` or decimal.
- Lists such as `symbols` and `sdCardFiles` show each entry folded to one line; click one to open it.

If the file isn't valid JSON, the page shows the error and won't change anything until it's fixed.

## Paths

Relative paths in a project file are resolved against one of two folders:

- **The workspace folder.** In VSCode, that's the folder you have open. Through the [MCP server](/mcpagent) it's the nearest folder at or above the project file that has a `.vscode` folder, or the project file's own folder if there isn't one, so the same project file works in both.
- **`basePath`.** It defaults to the workspace folder. If you set it to a relative path, that's relative to the workspace folder too.

`source`, `files`, `romFile`, `sdCard`, `sdCardOutput` and the `sdCardFiles` sources are relative to `basePath`. `outputFolder` is relative to the workspace folder. Absolute paths always work as they are.

## Example

```json
{
    "source": "main.bmasm",
    "outputFolder": "out",
    "directRun": true,
    "startStepping": true,
    "compileOptions": {
        "displaySegments": true,
        "displayVariables": true,
        "binFolder": "bin"
    },
    "sdCardFiles": [
        { "source": "assets/*.bin", "dest": "" }
    ],
    "symbols": [
        { "symbols": "kernal.sym", "romBank": 0 }
    ]
}
```

## Properties

| Name | Type | Default | Description |
| ---- | ---- | ------- | ----------- |
| `source` | string | `""` | Main source file. |
| `startStepping` | bool | `false` | Start the session paused, ready to step. `stopOnEntry` in `launch.json` is ignored. |
| `directRun` | bool | `false` | Run the compiled code directly. If `false`, compile it and add it to the SD card as a file instead. |
| `autobootRun` | bool | `true` | Run the application by writing an `AUTOBOOT.X16`. Not written if the file already exists. |
| `autobootFile` | string | `""` | Write `AUTOBOOT.X16` to run this named file instead. Overrides `autobootRun`. |
| `outputFolder` | string | `""` | Where to save the `.prg` and other host-side build outputs. Not the SD card. |
| `startAddress` | int | `-1` | Start address. `-1` (or omitted) starts the ROM normally from the reset vector at `$fffc`. |
| `romFile` | string | `""` | ROM file to use. |
| `emulatorDirectory` | string | `""` | Folder holding the official X16 emulator. Its `rom.bin` is used if `romFile` is not set; ROM-bank symbols are loaded from here using `romBankNames` + `.sym`. |
| `symbols` | [SymbolsFile](#symbols)[] | `[]` | Symbol files to import. |
| `romBankNames` | string[] | *(the 16 standard banks)* | Display names for the ROM banks. Defaults to `Kernal, Keymap, Dos, Fat32, Basic, Monitor, Charset, Diag, Graph, Demo, Audio, Util, Bannex, X16Edit1, X16Edit2, Basload`. |
| `romBankSymbols` | string[] | `[]` | Per-bank symbol files that override the defaults. |
| `ramBankNames` | string[] | `[]` | Display names for the RAM banks. |
| `machine` | string | `"CommanderX16"` | The machine the project is for. See [Machine and CPU](#machine-and-cpu). |
| `cpu` | string | *(the machine's own)* | The CPU the project is for: `WDC65c02` or `WDC65c816`. See [Machine and CPU](#machine-and-cpu). |
| `keyboardBuffer` | byte[] | `[]` | Prefill the keyboard buffer. 16 bytes max; the rest are discarded. |
| `mouseBuffer` | byte[] | `[]` | Prefill the mouse buffer. 8 bytes max; the rest are discarded. |
| `nvRam` | [RtcNvram](#rtcnvram) | `{}` | RTC NVRAM contents. |
| `sdCard` | string | `""` | SD card image to start with. |
| `sdCardOutput` | string | `""` | SD card image to write. May end `.gz` or `.zip` to compress. |
| `sdCardFinalOutput` | string | `""` | SD card image to write once emulation finishes. May end `.gz` or `.zip`. |
| `sdCardFiles` | [SdCardFile](#sdcardfiles)[] | `[]` | Files to add to the SD card. Wildcards accepted. Added in the order listed. |
| `cartridge` | string | `""` | Cartridge file to load. |
| `wifi` | bool | `false` | Enable the [WiFi card](/emulator/wificard) at `$9fe0`. |
| `rtc` | string | `"host"` | What the RTC starts at: `"host"` (the host's local date and time), `"stopped"` (stopped at 2000-01-01, as the chip is at power on) or a date and time, eg `"2026-01-01T12:00:00"`. The clock then runs with the emulated CPU, so it stops while the debugger is paused. Setting the time from the X16 never changes the host's. |
| `fxFixed` | bool | `false` | Make VERA behave like the official emulator where it differs from the hardware: VERA FX, and the palette offset in 1bpp bitmaps. Off matches the hardware. See [FX fixed mode](#fx-fixed-mode). |
| `veraFlash` | string | `""` | VERA's SPI flash (2MB, which holds its bitstreams) at the start, from a file. It's only read. Without it the flash starts erased. See [VERA's flash](#veras-flash). |
| `veraFlashOutput` | string | `""` | Where to save all of VERA's flash when the session ends. |
| `veraJp1` | bool | `false` | Start with VERA's JP1 jumper closed, which sends VERA's SPI chip select to its flash rather than the SD card. |
| `record` | [Record](#record) | `null` | Video recording to MP4: the whole session, or the settings for `.capturevideo` and the Start Video Recording command. |
| `debugMode` | [DebugMode](/basic/projectfile#debugging-basic-without-the-extension) | `null` | Debug something other than the 6502 code with a plug-in, eg BASIC or C. See [BASIC Project Files](/basic/projectfile#debugging-basic-without-the-extension) and [Oscar64 Settings](/oscar64/settings#using-it-without-the-extension). |
| `romSource` | [RomSource](#romsource)[] | `[]` | Files to load into ROM banks. |
| `compileOptions` | [CompileOptions](#compileoptions) | `null` | Compilation options. |
| `memoryFillValue` | byte | `0` | Value to fill CPU RAM and VRAM with at startup. |
| `breakpoints` | int[] | `[]` | Addresses to break on at startup. |
| `historySize` | int | `0x800000` | Size of the CPU history buffer. Must be a power of two. |
| `windowScale` | float | `1` | Multiplier for the emulator display window. |
| `windowPosition` | `{ "x": int, "y": int }` | *(last position)* | Screen position of the emulator display window's client area. If not set, the window opens where it was last closed. If the position is off screen, the window is centred on the main monitor. |
| `muteAudio` | bool | `false` | Don't play audio. Only the output is silenced, emulation is unaffected. |
| `hotKeys` | bool | `false` | Let the emulator window use the [hot keys](/emulator#nmi-button-and-hot-keys), eg Menu + Left Ctrl + N to press the NMI button. Off by default, so every key goes to the X16. |
| `basePath` | string | *(workspace folder)* | Base path that other relative paths are resolved against. A relative `basePath` is itself relative to the workspace folder. See [Paths](#paths). |
| `files` | [file](#files)[] | `[]` | Additional files to compile and debug. |

## Machine and CPU

`machine` and `cpu` say what the project is for. The code is compiled for that CPU, the emulator has it, and the debugger and the editor follow. Without them it's a Commander X16 with its 65c02.

For an X16 with a 65816:

```json
{
    "source": "main.bmasm",
    "machine": "CommanderX16",
    "cpu": "WDC65c816"
}
```

The settings page offers `CSG65ce02` too. The compiler can build for that, but the emulator doesn't have it.

[65816](/compiler/65816) covers writing for one. To run the same project on the other CPU, to check it works on both, put a `cpu` in a second [launch configuration](/debugger/#the-launch-config).

## FX fixed mode

The emulator's VERA follows the VERA Verilog ([`addr_data.v`](https://github.com/X16Community/vera-module/blob/main/fpga/source/addr_data.v), [`mult_accum.v`](https://github.com/X16Community/vera-module/blob/main/fpga/source/mult_accum.v) and [`layer_renderer.v`](https://github.com/X16Community/vera-module/blob/main/fpga/source/graphics/layer_renderer.v)), so it does what a real X16 does. In a few places that differs from the official emulator, and from the [VERA FX reference](https://github.com/X16Community/x16-docs/blob/master/X16%20Reference%20-%2010%20-%20VERA%20FX%20Reference.md) and the VERA reference. `fxFixed` switches those to the official emulator's behaviour, despite its name not only for FX:

| | Hardware (`fxFixed` off) | `fxFixed` on |
| --- | --- | --- |
| Steep 4bpp lines with the line helper | ADDR0's nibble increment doesn't change ADDR1's nibble. With ADDR0 on nibble 0 that adds nothing going forwards and a byte (two pixels) going backwards, so they don't draw properly. | ADDR1's nibble steps in ADDR0's direction, so they draw properly. |
| Accumulating with the multiplier off | The accumulator loads the cache. This is from `mult_accum.v` and hasn't been checked on hardware. | Adds (or subtracts) the product. |
| Polygon filler DATA0 reads with one-byte cycling | The cache moves on as set by the two-byte increment mode. | The cache always moves on a byte. |
| 1bpp bitmaps | The palette offset in H-Scroll (11:8), and T256C, are ignored: a set pixel is always colour 1. The [VERA reference](https://github.com/X16Community/x16-docs/blob/master/X16%20Reference%20-%2009%20-%20VERA%20Programmer's%20Reference.md#bitmap-mode-1248-bpp) says the offset applies, as in the other bitmap modes. | The palette offset (and T256C) apply, as in the other bitmap modes. |

A program that relies on `fxFixed` won't behave the same on a real X16, so leave it off to see what the hardware does.

The [FX Line Draw 4bpp](/examples/fx-line-draw-4bpp) example draws a line in each direction to compare the two line draw behaviours.

## VERA's flash

VERA loads its bitstream from a 2MB SPI flash chip, a W25Q16. On the X16 it's reached through VERA's SPI registers (`$9f3e` and `$9f3f`) with VERA's JP1 jumper closed, which is how VERA is updated from the X16. With JP1 open, as normal, the same registers reach the SD card.

The emulator has the flash too, so a program that writes it can be tried safely:

- `veraFlash` is the starting contents. The file is never written, so it can be a backup of a real VERA's flash.
- `veraFlashOutput` is where the contents are saved when the session ends, to compare or to start the next session from.
- JP1 starts as `veraJp1` says. Change it while running with *JP1 Closed* in the *VERA* scope of the Variables view, or the MCP's `set_vera_jp1`. The *Flash* entry next to it shows the contents, as does the memory space `veraflash`.

```json
{
    "veraFlash": "flash/vera-backup.bin",
    "veraFlashOutput": "flash/vera-after.bin"
}
```

The flash answers the commands flash tools use: read ID (`$9f`), unique ID (`$4b`), status (`$05`), write enable and disable (`$06`, `$04`), read (`$03`), fast read (`$0b`), page program (`$02`), and 4K and 64K erase (`$20`, `$d8`). It's never busy. As on the chip, programming only clears bits and wraps within its 256 byte page, and an erase or program needs a write enable first.

The emulator doesn't reload VERA from the flash: what's written there doesn't change how VERA behaves.

## record

Settings for [video recording](/debugger/videorecording), which needs ffmpeg.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `path` | string | Yes | The MP4 to write, relative to the project. `{date}` becomes the date and time, `{n}` the first free number. Defaults to `recordings/capture-{n}.mp4`. |
| `wholeSession` | bool | Yes | Record from the start of the session to the end. Defaults to `false`. |
| `scale` | int | Yes | Whole number scale for the 640x480 display, nearest neighbour so pixels stay sharp. Defaults to `2`, which compresses better than `1`. |
| `lossless` | bool | Yes | If the encoder can't keep up, wait for it rather than repeat frames. Every frame is kept, but the emulator can slow down. Defaults to `false`. |
| `ffmpegPath` | string | Yes | The ffmpeg to use. Found on the `PATH` if not set. |

```json
{
    "record": {
        "wholeSession": true,
        "path": "recordings/session-{date}.mp4",
        "scale": 2
    }
}
```

## files

Each entry has a `type` of either `bitmagic` or `cc65`, with different fields.

### bitmagic

| Name | Type | Description |
| ---- | ---- | ----------- |
| `type` | `"bitmagic"` | |
| `filename` | string | The `.bmasm` file. |
| `cpu` | string \| string[] | Optional. The CPU this file is compiled for, if it isn't the project's. A list is for a file that has to run on any of them, which can only use the instructions they share. See [Support both CPUs](/compiler/65816#support-both-cpus). |
| `outputFilename` | string | Optional. The file to write the main output to, eg `GAME.PRG` or `BIN/GAME.PRG`. Defaults to the source name with a `.prg` extension, so `main.bmasm` writes `MAIN.PRG`. It's written with a two-byte load address header, so it can be loaded with `LOAD`, unless the name ends `.bin`. Two files can't write the same output, so give each a different source name or `outputFilename`. |

### cc65

See [Debugging a ca65 Project](/ca65/debugging) for how to build and debug a ca65 program.

| Name | Type | Description |
| ---- | ---- | ----------- |
| `type` | `"cc65"` | |
| `outputs` | [Cc65Output](#cc65-output)[] | The binaries ld65 produced. Filenames can use wildcards, eg `DAT/*`. |
| `debugFile` | string | Required. The ld65 `--dbgfile` output, which provides the source map. |
| `objectFiles` | string[] | Optional. The `.o` files, checked against the outputs to catch out of date builds. Wildcards accepted. |
| `sourcePath` | string | Extra folder to search for source files. |
| `includes` | string[] | Extra source files (eg `.mac`) to use when a source file in the debug file can't be found. Matched by filename. |
| `filemap` | [Cc65FileMap](#cc65-file-map)[] | Path rewrites, applied to paths in the debug file. |
| `basepath` | string | Folder ca65 and ld65 were run from, relative to the project. |
| `config` | string | No longer used. |
| `defaultOutputFile` | string | No longer used. |

#### cc65 output

| Name | Type | Description |
| ---- | ---- | ----------- |
| `filename` | string | The produced binary, as named in the debug file. Wildcards accepted. |
| `startAddress` | int | Optional. Address it is loaded at; taken from the debug file if not set. |
| `default` | bool | No longer used. |
| `hasHeader` | bool | The file has a two-byte load-address header. Default `true`. |
| `referenceFile` | string | Read this file instead of `filename`. |

#### cc65 file map

| Name | Type | Description |
| ---- | ---- | ----------- |
| `path` | string | Path prefix to match in the debug file. |
| `replace` | string | What to replace it with. |

## symbols

| Name | Type | Description |
| ---- | ---- | ----------- |
| `symbols` | string | The symbol file. Required. |
| `romBank` | int? | ROM bank the symbols are for. Omit for a non-bank file. If set, symbols outside the ROM area are discarded. |
| `ramBank` | int? | RAM bank the symbols are for. Omit for a non-bank file. If set, symbols outside the RAM area are discarded. |
| `filename` | string | X16 filename the symbols belong to. Omit if not for an X16 binary. |
| `rangeDefinitions` | [RangeDefinition](#range-definition)[] | Memory ranges that are jump tables, used to synthesise extra symbols. |

### Range definition

| Name | Type | Description |
| ---- | ---- | ----------- |
| `start` | string | Start address of the jump table, in hex: `"0xfebd"`, `"$febd"` or `"febd"`. |
| `end` | string | End address of the jump table, in hex. |
| `type` | string | Only `jumptable` is supported. |

### About symbol files

A `.sym` file is the cc65 / VICE label format: one `al <hex address> .<name>` per line. `ld65 -Ln game.sym` produces one for a ca65 build, and the x16-rom build produces one per ROM bank (`kernal.sym`, `basic.sym`, and so on).

Set `emulatorDirectory` to an X16 emulator checkout and the ROM-bank symbol files are picked up automatically, named from `romBankNames`. A symbol at `$c000` or above needs `romBank` set; one in `$a000` to `$bfff` needs `ramBank`; symbols in the wrong area for the bank are dropped.

`rangeDefinitions` names ranges of `jmp` instructions, such as the KERNAL jump table. The debugger follows each `jmp` and gives its target a symbol, so calls made through the table decompile with names.

## sdCardFiles

| Name | Type | Description |
| ---- | ---- | ----------- |
| `source` | string | File(s) on the host. Wildcards and directories accepted. |
| `dest` | string | Destination directory on the SD card. |
| `allowOverwrite` | bool | Allow overwriting files already on the card. Default `true`. |

## rtcNvram

| Name | Type | Description |
| ---- | ---- | ----------- |
| `file` | string | File to load into `0x00` to `0x60` of the RTC NVRAM. Ignored if `data` is set. |
| `data` | byte[] | Bytes to load into `0x00` to `0x60` of the RTC NVRAM. |
| `writeFile` | string | File to write the RTC NVRAM to at the end. Overwrites. |

## romSource

| Name | Type | Description |
| ---- | ---- | ----------- |
| `filename` | string | File to load. |
| `bank` | int | ROM bank to load it into. |
| `address` | string \| int | Address within the bank, eg `49152`. A string is read as an expression. The settings page turns `$c000` or `0xc000` into a number for you. Default `"0"`. |

## compileOptions

| Name | Type | Description |
| ---- | ---- | ----------- |
| `displayVariables` | bool | List all names and their values. |
| `displaySegments` | bool | List the segments. |
| `displaySymbols` | bool | Log symbol loading. |
| `displayCode` | bool | Show generated code. |
| `displayData` | bool | Show generated data. |
| `rebuild` | bool | Force a full rebuild. |
| `binFolder` | string | Folder for the built template assemblies and generated files, relative to the base path. Default `bin`, whether it's left out, empty, or there's no `compileOptions` at all. |
| `saveGeneratedBmasm` | bool | Write the generated `.bmasm` to the bin folder. Default `true`. |
| `saveGeneratedTemplate` | bool | Write the generated template C# to the bin folder. Default `false`. |
| `savePreGeneratedTemplate` | bool | Write the pre-template intermediate to the bin folder. Default `false`. |
| `warnOnBranchOverPage` | bool | Warn when a branch crosses a page boundary. |

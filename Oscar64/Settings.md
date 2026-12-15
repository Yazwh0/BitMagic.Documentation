---
layout: page
title: Oscar64 Settings
permalink: /oscar64/settings
description: The project file and launch.json settings for debugging C compiled with Oscar64, the extension's settings, and debugging a .prg you've built yourself.
---
# Oscar64 Settings

Pressing `F5` on a C file needs no setup. This page is for when you want more control: a project file, a `launch.json` entry, the extension's settings, or a `.prg` from your own build.

## The project file

A project's settings live in `oscar64.bitmagic.json`, next to its main C file: what to build, how to debug it, and the X16 it runs on (the SD card's files, what memory starts as, the ROM, the window and so on). *X16 Oscar64: Create X16 Oscar64 Project* makes one, and so does *X16 Oscar64: Open Project Settings* in a folder without one.

It opens in a settings page, grouped as *Build*, *Debugging*, *SD Card*, *Startup* and so on, with a description and a file picker where one helps. Settings you leave at their default stay out of the file. *Open JSON*, on the page or in the title bar, opens the file as text, where it has completion and checking too; *Open Project Settings* at the top goes back.

```json
{
    "debugMode": {
        "package": "BitMagic.X16Oscar64.Debugger",
        "settings": {
            "source": "src/game.c",
            "compilerArgs": ["-i=include", "-dDEBUG"],
            "stopOnEntry": true
        }
    },
    "sdCardFiles": [ { "source": "data/*.bin" } ],
    "memoryFillValue": 0
}
```

It's a BitMagic project file, so the X16's settings are BitMagic's, and the Oscar64 settings are in `debugMode.settings`:

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `source` | string | No | The C file to compile: the one with `main` in it. Not needed with `programs`. |
| `programs` | [Program](#several-programs)[] | Yes | Several programs to build and debug in one session, instead of `source`. |
| `outputFolder` | string | Yes | Where the `.prg`, `.dbj` and the rest go. A `build` folder next to the source by default. |
| `compilerArgs` | string[] | Yes | More Oscar64 arguments, eg `-i=include` (which hovers use to find your headers too) or `-dDEBUG`. |
| `program` | string | Yes | The `.prg` to debug, if not the one the source builds: one built with `-g`, with its `.dbj` next to it. |
| `dbj` | string | Yes | The debug information, if it isn't the `.dbj` next to the program. Only used when X16D runs the project itself. |
| `stopOnEntry` | bool | Yes | Stop on `main`'s first line. `false` by default. |
| `run` | bool | Yes | `true` (the default) loads the program at `READY` and runs it. `false` leaves it for something else to load and run, eg your own `AUTOBOOT.X16`. |
| `onProgramEnd` | string | Yes | `ready` (the default) carries on at `READY` when `main` returns. `terminate` ends the debug session. |
| `renderOnStop` | bool | Yes | `true` (the default) draws the whole screen when stopping, so output shows straight away. |
| `sourceFolder` | string | Yes | Where to find sources whose paths in the `.dbj` don't exist here (a `.prg` built on another machine), by file name. |

Paths are relative to the project file's folder, or to its `basePath` if it has one. The BitMagic settings it doesn't use (the ones for building and starting assembly programs, such as `files` and `autobootRun`) aren't on the page.

The file is used by `F5`, *Compile C File with Oscar64* and the hovers, for its own source and any other C file in its folder or below. Without one, the [extension settings](#extension-settings) are used instead.

### Several programs

A project can be several programs, such as a menu and the game it loads, debugged in one session. List them in `programs` instead of giving a `source`:

```json
{
    "debugMode": {
        "package": "BitMagic.X16Oscar64.Debugger",
        "settings": {
            "programs": [
                { "filename": "menu/menu.c" },
                { "filename": "game/game.c", "outputFilename": "GAMES/GAME.PRG", "compilerArgs": ["-dLEVELS=8"] }
            ],
            "compilerArgs": ["-i=include"]
        }
    }
}
```

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `filename` | string | No | The C file to compile: the one with `main` in it. |
| `outputFilename` | string | Yes | Its name on the SD card, eg `GAME.PRG`, or `GAMES/GAME.PRG` to put it in a folder. The `.prg`'s name in capitals by default. |
| `compilerArgs` | string[] | Yes | More Oscar64 arguments for this program, after the project's `compilerArgs`. |
| `program` | string | Yes | The `.prg` to debug instead, if you build it yourself: one built with `-g`, with its `.dbj` next to it. |

These are the same names as a BitMagic project's `files`, which does the same for assembly. `F5`:

1. builds every program, stopping if any has errors;
2. puts each one on the SD card as its `outputFilename`, fresh from the build;
3. runs the first one, unless `run` is `false`.

From then on, whichever program the X16 loads is the one debugged: see [Debugging several programs](/oscar64/debugging#debugging-several-programs), which has [an example](/oscar64/debugging#an-example-a-menu-that-loads-the-game) of a menu that loads the game.

*Compile C File with Oscar64* builds a file with its own program's `compilerArgs`, and *Debug C File on the X16* debugs that file by itself.

## launch.json

A project's `launch.json` only needs to name the project file, and new projects get this one:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "type": "oscar64",
            "request": "launch",
            "name": "Debug on the X16",
            "project": "${workspaceFolder}/oscar64.bitmagic.json"
        }
    ]
}
```

A configuration's own settings win over the project's, so you can have one that stops on entry and one that doesn't, or one per program. Without a project file it says everything itself:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "type": "oscar64",
            "request": "launch",
            "name": "Debug the game",
            "program": "${workspaceFolder}/src/game.c",
            "compilerArgs": ["-i=include", "-dDEBUG"],
            "stopOnEntry": true
        }
    ]
}
```

`${file}` as the `program` debugs whichever C file is open.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `program` | string | Yes | The C file to compile and debug, or a `.prg` Oscar64 built with `-g`, with its `.dbj` next to it. The project's `source` if not given. |
| `project` | string | Yes | The project: an `oscar64.bitmagic.json`, or a BitMagic `project.json` to take only the X16's settings from (the ROM, SD card, window and so on). If not given, the `oscar64.bitmagic.json` in the program's folder or one above it is used. |
| `compile` | bool | Yes | Compile a C `program` first. `true` by default; `false` uses the `.prg` already in `outputFolder`. |
| `compilerArgs` | string[] | Yes | More Oscar64 arguments, after the project's (or, without a project, the `bitMagicX16Oscar64.compilerArgs` setting's). |
| `outputFolder` | string | Yes | Where the `.prg`, `.dbj` and the rest go. A `build` folder next to the program by default. |
| `stopOnEntry` | bool | Yes | Stop on `main`'s first line. `false` by default. |
| `run` | bool | Yes | `true` (the default) loads the program at `READY` and runs it. `false` leaves it for something else to load and run, eg your own `AUTOBOOT.X16`. |
| `onProgramEnd` | string | Yes | `ready` (the default) carries on at `READY` when `main` returns. `terminate` ends the debug session. |
| `renderOnStop` | bool | Yes | `true` (the default) draws the whole screen when stopping, so output shows straight away. |
| `romFile` | string | Yes | The ROM to use, if not the project's or BitMagic's. |
| `sourceFolder` | string | Yes | Where to find sources whose paths in the `.dbj` don't exist here (a `.prg` built on another machine), by file name. |

The extension always passes `-tm=x16 -g -n` to Oscar64, and `-O0` unless your arguments have an `-O` option of their own.

## Extension settings

`compilerArgs` here is for programs without a project file. A project's own `compilerArgs` are used instead, so a project builds the same on any machine.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `bitMagicX16Oscar64.compilerPath` | string | Yes | `oscar64.exe`, or the folder it's in. If empty, `oscar64` on the `PATH`, or else the extension offers to download it. |
| `bitMagicX16Oscar64.compilerArgs` | string[] | Yes | Oscar64 arguments for every build, eg `["-i=include"]`. |
| `bitMagicX16Oscar64.showRunButtons` | bool | Yes | Show *Debug* and *Run on the X16* in the editor title for C files. `true` by default. |
| `bitMagicX16Oscar64.openScreen` | bool | Yes | Open the X16 Screen tab when a program starts debugging. `true` by default. |
| `bitMagicX16Oscar64.screenScale` | string | Yes | How big the X16 Screen tab draws the display: `fit` makes it as big as the tab (the default), and `1`, `2` or `3` give a fixed 1, 2 or 3 times its 640x480, scrolling if the tab is smaller. The Scale dropdown in the tab's toolbar sets it too. |
| `bitMagicX16Oscar64.debugModePath` | string | Yes | A debugger build to use instead of the extension's, for working on the debugger itself. |

## Debugging a .prg from your own build

If you build with a makefile or a script, point `program` at the `.prg`, in the project file or in a launch configuration:

```json
{
    "type": "oscar64",
    "request": "launch",
    "name": "Debug my build",
    "program": "${workspaceFolder}/bin/game.prg"
}
```

Build with Oscar64's `-g` so it writes `game.dbj` next to `game.prg`, and with `-O0` (and native code, the default) so there's something to follow. The source paths in the `.dbj` are where it was compiled; if that was somewhere else, set `sourceFolder`.

## Using it without the extension

The debugger itself is a debug mode for X16D, and an `oscar64.bitmagic.json` names it as a NuGet package, so X16D can run the project directly once the extension has built it: without a `program`, the debugger debugs the `.prg` its `source` builds. X16D doesn't build it, and for now it needs telling not to start the program itself:

```json
{
    "autobootRun": false,
    "startStepping": false,
    "debugMode": {
        "package": "BitMagic.X16Oscar64.Debugger",
        "settings": {
            "source": "src/game.c"
        }
    }
}
```

The debugger uses the `settings` in the project file's table apart from those about compiling. From VS Code the extension uses its own copy of the debugger, not the package.

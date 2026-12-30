---
layout: page
title: Prog8 Settings
permalink: /prog8/settings
description: The project file and launch.json settings for debugging Prog8 programs, the extension's settings, and the tools it uses.
---
# Prog8 Settings

Pressing `F5` on a Prog8 file needs no setup once Java and 64tass are installed. When you open a folder with `.p8` files, the extension checks for them (and for the Prog8 compiler) and tells you what's missing, with a button to fix it; *X16 Prog8: Check Tools* runs the same check whenever you like. This page is for when you want more control: a project file, a `launch.json` entry, the extension's settings, or where it finds its tools.

## The project file

A project's settings live in `prog8.bitmagic.json`, next to its main Prog8 file: what to build, how to debug it, and the X16 it runs on (the SD card's files, what memory starts as, the ROM, the window and so on). *X16 Prog8: Create X16 Prog8 Project* makes one, and so does *X16 Prog8: Open Project Settings* in a folder without one.

It opens in a settings page, grouped as *Build*, *Debugging*, *SD Card*, *Startup* and so on, with a description and a file picker where one helps. Settings you leave at their default stay out of the file. *Open JSON*, on the page or in the title bar, opens the file as text, where it has completion and checking too; *Open Project Settings* at the top goes back.

```json
{
    "debugMode": {
        "package": "BitMagic.X16Prog8.Debugger",
        "settings": {
            "source": "src/game.p8",
            "compilerArgs": ["-srcdirs", "lib"],
            "stopOnEntry": true
        }
    },
    "sdCardFiles": [ { "source": "data/*.bin" } ],
    "memoryFillValue": 0
}
```

It's a BitMagic project file, so the X16's settings are BitMagic's, and the Prog8 settings are in `debugMode.settings`:

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `source` | string | No | The Prog8 file to compile: the main module, with `main.start` in it. |
| `outputFolder` | string | Yes | Where the `.prg` and the rest of the build go. A `build` folder next to the source by default. |
| `optimise` | bool | Yes | Let Prog8 optimise. `false` by default. |
| `compilerArgs` | string[] | Yes | More `prog8c` arguments. |
| `program` | string | Yes | The `.prg` to debug, if not the one the source builds: one built before, with its `.p8vars` and the rest next to it. |
| `stopOnEntry` | bool | Yes | Stop on `main.start`'s first line. `false` by default. |
| `run` | bool | Yes | `true` (the default) loads the program at `READY` and runs it. `false` leaves it for something else to load and run, eg your own `AUTOBOOT.X16`. |
| `onProgramEnd` | string | Yes | `ready` (the default) carries on at `READY` when the program ends. `terminate` ends the debug session. |
| `renderOnStop` | bool | Yes | `true` (the default) draws the whole screen when stopping, so output shows straight away. |
| `stepIntoLibrary` | bool | Yes | Step into the Prog8 library rather than running through it. `false` by default. |
| `breakpointDirectives` | bool | Yes | Stop at `%breakpoint`. `true` by default. |
| `sourceFolder` | string | Yes | Where to find sources the build's paths don't find (a program built on another machine): by relative path, then by file name. |

Paths are relative to the project file's folder, or to its `basePath` if it has one. The BitMagic settings it doesn't use (the ones for building and starting assembly programs, such as `files` and `autobootRun`) aren't on the page.

The file is used by `F5`, *Compile Prog8 File* and the builds when you save, for its own source and any other Prog8 file in its folder or below. Without one, the [extension settings](#extension-settings) are used instead.

## launch.json

A project's `launch.json` only needs to name the project file, and new projects get this one:

```json
{
    "version": "0.2.0",
    "configurations": [
        {
            "type": "prog8",
            "request": "launch",
            "name": "Debug on the X16",
            "project": "${workspaceFolder}/prog8.bitmagic.json"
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
            "type": "prog8",
            "request": "launch",
            "name": "Debug the game",
            "program": "${workspaceFolder}/src/game.p8",
            "compilerArgs": ["-srcdirs", "lib"],
            "stopOnEntry": true
        }
    ]
}
```

`${file}` as the `program` debugs whichever Prog8 file is open.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `program` | string | Yes | The Prog8 file to compile and debug, or a `.prg` the extension built before. The project's `source` if not given. |
| `project` | string | Yes | The project: a `prog8.bitmagic.json`, or a BitMagic `project.json` to take only the X16's settings from (the ROM, SD card, window and so on). If not given, the `prog8.bitmagic.json` in the program's folder or one above it is used. |
| `compile` | bool | Yes | Compile a `.p8` `program` first. `true` by default; `false` uses the build already in `outputFolder`. |
| `compilerArgs` | string[] | Yes | More `prog8c` arguments, after the project's (or, without a project, the `bitMagicX16Prog8.compilerArgs` setting's). |
| `optimise` | bool | Yes | Let Prog8 optimise. The project's setting, or without a project the `bitMagicX16Prog8.optimise` setting (off), by default. |
| `outputFolder` | string | Yes | Where the `.prg` and the rest go. A `build` folder next to the program by default. |
| `stopOnEntry` | bool | Yes | Stop on `main.start`'s first line. `false` by default. |
| `run` | bool | Yes | `true` (the default) loads the program at `READY` and runs it. `false` leaves it for something else to load and run, eg your own `AUTOBOOT.X16`. |
| `onProgramEnd` | string | Yes | `ready` (the default) carries on at `READY` when the program ends. `terminate` ends the debug session. |
| `stepIntoLibrary` | bool | Yes | Step into the Prog8 library rather than running through it. The project's setting, or without a project the `bitMagicX16Prog8.stepIntoLibrary` setting (off), by default. |
| `breakpointDirectives` | bool | Yes | Stop at `%breakpoint`. `true` by default. |
| `renderOnStop` | bool | Yes | `true` (the default) draws the whole screen when stopping, so output shows straight away. |
| `romFile` | string | Yes | The ROM to use, if not the project's or BitMagic's. |
| `sourceFolder` | string | Yes | Where to find sources the build's paths don't find (a program built on another machine): by relative path, then by file name. |

The extension always passes `-target cx16`, `-dumpvars` and `-asmlist` to `prog8c` (the debugger reads the variables dump and the listing), and `-noopt` unless `optimise` is on.

## Extension settings

`compilerArgs`, `optimise` and `stepIntoLibrary` here are for programs without a project file. A project's own settings are used instead of them, so a project builds the same on any machine.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `bitMagicX16Prog8.compilerPath` | string | Yes | A `prog8c-*-all.jar`, the folder it's in, or a `prog8c` launcher. If empty: `PROG8C`, a copy the extension downloaded, a `prog8c` launcher or `prog8c-*-all.jar` in a `PATH` folder, or else the extension offers to download Prog8 14.0. |
| `bitMagicX16Prog8.prog8Version` | string | Yes | The Prog8 to build with, a dropdown in the Settings page, downloaded from its GitHub releases as soon as it's set: the version the debugger is tested with (14.0, the default), the latest release (`latest`), the latest including betas (`latest-beta`), a particular release, or *Other* (`other`). `compilerPath` wins over it if set. |
| `bitMagicX16Prog8.prog8VersionOther` | string | Yes | The version to build with when `prog8Version` is *Other*, typed in: eg `14.1-BETA1`, a release newer than the extension's list. |
| `bitMagicX16Prog8.javaPath` | string | Yes | `java`, or a JDK folder, Java 17 or later. If empty: `JAVA_HOME`, the `PATH`, then the usual install folders (Adoptium, Oracle, Microsoft, Zulu, Corretto, Liberica, Semeru), using the first that's new enough. |
| `bitMagicX16Prog8.tass64Path` | string | Yes | `64tass`, or the folder it's in, 1.58 or later. If empty: `TASS64`, then the `PATH`. |
| `bitMagicX16Prog8.compilerArgs` | string[] | Yes | `prog8c` arguments for every build, eg `["-srcdirs", "lib"]`. |
| `bitMagicX16Prog8.optimise` | bool | Yes | Let Prog8 optimise. `false` by default. |
| `bitMagicX16Prog8.compileOnSave` | bool | Yes | Compile a program in the background when you save one of its files; see [Compiling when you save](#compiling-when-you-save). `true` by default. |
| `bitMagicX16Prog8.stepIntoLibrary` | bool | Yes | Step into the Prog8 library. `false` by default. |
| `bitMagicX16Prog8.showRunButtons` | bool | Yes | Show *Debug* and *Run on the X16* in the editor title for Prog8 files. `true` by default. |
| `bitMagicX16Prog8.openScreen` | bool | Yes | Open the X16 Screen tab when a program starts debugging. `true` by default. |
| `bitMagicX16Prog8.debugModePath` | string | Yes | A debugger build to use instead of the extension's, for working on the debugger itself. |

## Compiling when you save

When you save a Prog8 file, the extension compiles its program in the background, the same way `F5` would. That's what keeps [hovers and look ups](/prog8/#looking-up-registers-and-rom-routines) up to date, and it puts the compiler's errors and warnings in the *Problems* view without you pressing `F5`.

- It works out which program a file belongs to from earlier builds, so saving a module compiles the programs that import it. A file with a `main` block is compiled itself, and also when you open it if it hasn't been built yet.
- It uses the same `compilerArgs` and `optimise` as `F5`: the project file's (or the settings'), and a `launch.json` configuration for that program if there is one.
- The output goes in the extension's own storage, not your `build` folder, so it never gets in the way of a debug session that's running.
- Each compile takes a second or two, most of it Java starting up. If Java, 64tass or Prog8 is missing it quietly does nothing; the check when the folder opens tells you about those.

`F5` uses the work. If nothing has changed since the last build, it doesn't compile at all; if the program was compiled when you saved, it copies that build into the output folder instead of compiling again. *X16 Prog8: Compile Prog8 File* always compiles.

To turn it off:

```json
{
    "bitMagicX16Prog8.compileOnSave": false
}
```

Hovers then come from your last `F5` build, and `F5` still skips compiling when nothing has changed.

## Using a different Prog8

The debugger is made and tested with Prog8 14.0, and that's what the extension uses unless you say otherwise. It supports 12.3.1 and later; older versions write the files it reads differently. To use another supported version, run *X16 Prog8: Choose Prog8 Version*: it lists those releases from GitHub (and betas of versions not yet released), with the latest and the tested one marked, and downloads the one you pick. Or open the Settings page and pick it from the *Prog8 Version* dropdown, which lists the supported releases that were out when the extension was made; for a newer one, pick *Other* and type the version into *Prog8 Version Other* just below. Either way it's downloaded straight away. `latest` and `latest-beta` follow new releases as they come out (the list is checked twice a day).

```json
{
    "bitMagicX16Prog8.prog8Version": "12.3.5"
}
```

The *X16 Prog8* output says when the version isn't the tested one. A newer Prog8 can change the files the debugger reads, so if something looks wrong, try 14.0 before reporting it.

Up to 0.1.5 the extension used Prog8 12.3.5. Prog8 14 renames some of the library, so an older program might need a change or two: `list` is now `lists`, and on the X16 `psg2` is now `psg` (the old `psg` has gone). To leave a program as it is, pick 12.3.5 as above.

## What the build leaves

Next to `game.prg` in the output folder you'll find what the debugger reads:

| File | From | What it's for |
| ---- | ---- | ------------- |
| `game.asm` | Prog8 | The assembly, with each Prog8 line as a comment before its code. |
| `game.list` | 64tass, via Prog8 | Only its first lines are used: how 64tass was run. |
| `game.vice-mon-list` | 64tass, via Prog8 | The labels: where each subroutine and variable is. |
| `game.p8vars` | the extension | Prog8's `-dumpvars` output, the type of every variable. |
| `game.p8build.json` | the extension | How it was compiled and from which source files, so `F5` can tell whether it needs to compile again. |
| `game.lines.list` | the debugger | A listing made with 64tass's `--line-numbers`, which ties each address to its line of the assembly. Made the first time you debug a build. |

So a `.prg` you've built yourself can't be debugged unless it has a `.p8vars`; let the extension build it.

## Using it without the extension

The debugger itself is a debug mode for X16D, and a `prog8.bitmagic.json` names it as a NuGet package, so X16D can run the project directly once the extension has built it: without a `program`, the debugger debugs the `.prg` its `source` builds. X16D doesn't build it, and for now it needs telling not to start the program itself:

```json
{
    "autobootRun": false,
    "startStepping": false,
    "debugMode": {
        "package": "BitMagic.X16Prog8.Debugger",
        "settings": {
            "source": "src/game.p8",
            "tass64": "C:/Tools/64tass.exe"
        }
    }
}
```

The debugger uses the `settings` in the project file's table apart from those about compiling, plus `tass64` (for making the listing; found on the `PATH` if not given) and `libraryFolder` (a folder `prog8c -libdump` wrote, for stepping into the library). From VS Code the extension fills those in and uses its own copy of the debugger, not the package.

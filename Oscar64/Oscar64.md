---
layout: home
title: C with Oscar64
permalink: /oscar64/
description: Debug C for the Commander X16 in VSCode, compiled with Oscar64, with breakpoints, stepping, the call stack and typed variables.
image: /Images/Oscar64Icon.png
---
# C with Oscar64

**[Install BitMagic X16 Oscar64](vscode:extension/yazwh0.bitmagic-x16oscar64)** opens the extension straight in VSCode. It's also on the [VSCode Marketplace](https://marketplace.visualstudio.com/items?itemName=yazwh0.bitmagic-x16oscar64), and on [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16oscar64) for VSCodium.

You can debug C for the X16 in VSCode at the level of the C source: breakpoints on C lines, stepping a line at a time, the call stack of C functions, and your locals, parameters and globals shown with their real types. The programs are compiled with [Oscar64](https://github.com/drmortalwombat/oscar64) and run on the BitMagic emulator.

It's a separate extension, *BitMagic X16 Oscar64*, built on the [debugger](/debugger/). The debugger reads the debug information Oscar64 writes (its `.dbj` file) and checks it against the compiled code, as there are a few places it gets wrong.

## What you can do

- **Breakpoints** on C lines, with conditions (`i == 5`), hit counts and log points (`i is {i}`).
- **Step** a line at a time: into, over (a call runs without stopping) and out, through recursion too.
- **Step into your own assembler**: stepping into a call to an `__asm` function stops on its first instruction, and you carry on in the debugger's normal assembly view.
- **The call stack** shows each C function and the line it's on. Recursive calls each get their own frame, with their own locals.
- **Variables with their real types**: signed and unsigned integers, floats, bools, enums by name, pointers (which expand to what they point at), arrays (in pages) and structs.
- **Watches and hovers** take C expressions: `p->next->x`, `a[i] * 2`, `*(unsigned int *)&l`, `sizeof(struct Point)`.
- **Change a variable** while stopped.
- **Stop on a `BRK`** at the C line it was on.
- **Several programs** in one session, such as a menu and the game it loads: each is built and put on the SD card, and whichever is loaded is the one debugged.
- **See the X16's screen** in a VSCode tab, and type into it.
- **Hover over a register** (`vera.ctrl`, your own register macro, `0x9f25`) to see its entry in the Programmer's Reference Guide, and press `Ctrl+F1` to open it, with the [X16 Reference](/reference/) installed.

Compiler errors and warnings show in the *Problems* view.

## Getting started

1. Install *BitMagic X16 Oscar64* from the [VSCode Marketplace](vscode:extension/yazwh0.bitmagic-x16oscar64), or from [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16oscar64) for VSCodium. It installs the [BitMagic extension](/getting-started) too, if you don't have it already.
2. Open a folder with a C file.
3. Press `F5`.

The file is compiled with Oscar64 into a `build` folder next to it, loaded into the emulator and run. If Oscar64 isn't on your `PATH`, the extension offers to download it (on Windows; elsewhere, build it and tell the extension where it is in [Settings](/oscar64/settings)).

Here's something to try it on:

```c
#include <stdio.h>

int square(int n)
{
    return n * n;
}

int main(void)
{
    int total = 0;
    for (char i = 0; i < 4; i++)
        total += square(i);   // put a breakpoint here

    printf("TOTAL %d\n", total);
    return 0;
}
```

Put a breakpoint on the `total += square(i);` line, press `F5`, and you'll stop with `total` and `i` in the *Variables* pane. Press `F11` to step into `square`, and the call stack shows it called from `main`.

There's a slightly bigger example in [a project the extension can make](#creating-a-project).

## Creating a project

To start from scratch, let the extension write a project for you:

1. Run *X16 Oscar64: Create X16 Oscar64 Project* from the command palette (`Ctrl+Shift+P`). With no folder open, there's also a *Create X16 Oscar64 Project* button in the *Explorer*.
2. Pick a folder for it, an empty one or one you've just made.
3. The folder opens, in a new window if you already had one open.

It writes these files:

| File | What it is |
| ---- | ---------- |
| `main.c` | A small program with a struct array, a function and a loop, to try breakpoints, stepping and the *Variables* pane on. |
| `oscar64.bitmagic.json` | The [project file](/oscar64/settings#the-project-file): builds and debugs `main.c`. It opens in a settings page, where you add the SD card's files, compiler arguments and the rest. |
| `.vscode/launch.json` | A launch configuration that debugs the project. |
| `.vscode/extensions.json` | Recommends this extension and the [X16 Reference](/reference/), so VSCode offers them when someone opens the project without them. |
| `cspell.json` and `.vscode/oscar64-words.txt` | Oscar64's and the X16's words (`dcborder`, `__striped`, `VSPRMODE` and the rest) for [Code Spell Checker](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker), so it doesn't flag them. Add your own words to the list, or let its *Add to dictionary* quick fix do it. |

Files that are already there are left alone, and you're told which. Open `main.c`, set a breakpoint and press `F5`.

The project file is as small as it can be, as settings at their default stay out of it:

```json
{
    "debugMode": {
        "package": "BitMagic.X16Oscar64.Debugger",
        "settings": {
            "source": "main.c"
        }
    }
}
```

You don't need one to debug a C file (`F5` works without), but it's where you add [settings](/oscar64/settings) such as extra compiler arguments.

## Looking up registers

With the [X16 Reference](/reference/) installed, hover over a register in your C and you see its entry in the Programmer's Reference Guide; `Ctrl+F1` opens it beside your code.

```c
#include <cx16/vera.h>
#define MY_CTRL (*(volatile char *)0x9f25)

vera.ctrl = 0;          // ctrl in VERA, at $9F25: VERA's CTRL register
vera.dcborder = 2;      // DC_BORDER, at $9F2C
MY_CTRL = 1;            // your own register macro: CTRL again
__asm { jsr $ffd2 }     // the kernal's BSOUT (CHROUT is its other name)
```

The addresses come from the headers, so there's no need to build first. The extension reads `#define NAME (*(TYPE *)ADDRESS)` macros and the fields of the struct one points at: `vera` is a `VERA` at `$9F20`, so `vera.ctrl` is `$9F25`. It looks in Oscar64's own headers, the ones beside your file, and any `-i=` folders in `bitMagicX16Oscar64.compilerArgs`.

A few things to know:

- Numbers are only looked up when they're I/O (`$9F00` to `$9FFF`) or kernal (`$FE00` to `$FFFF`) addresses, so `0x0400` doesn't get a hover.
- It only does this in files for the X16: those that include a `cx16/` header, or that a build in the workspace used. Other C you have open, an STM32 project's register macros say, is left alone.
- It's a hover and `Ctrl+F1` only. *Look Up in the X16 Reference* isn't on the right-click menu for C, as it would be there in every C file.

## Examples

The extension's repository has two to open and press `F5` on:

| Example | What it is |
| ------- | ---------- |
| [`samples/hello`](https://github.com/Yazwh0/BitMagic.X16Oscar64/tree/main/samples/hello) | One program: a struct array, a function and a loop, to try breakpoints, stepping and the *Variables* pane on. It's what [*Create X16 Oscar64 Project*](#creating-a-project) writes. |
| [`samples/menu-and-game`](https://github.com/Yazwh0/BitMagic.X16Oscar64/tree/main/samples/menu-and-game) | [Several programs](/oscar64/debugging#debugging-several-programs): a menu that chooses a level, then loads and runs the game from its own code. A breakpoint in the game is set as soon as the menu loads it. See [how it works](/oscar64/debugging#an-example-a-menu-that-loads-the-game). |

## Find out more

- [Debugging](/oscar64/debugging): breakpoints, stepping, the call stack, variables and watches, and what Oscar64 does that you'll notice.
- [Settings](/oscar64/settings): the project file, the `launch.json` settings, the extension's own, and debugging a `.prg` you've built yourself.

Only native code can be debugged. Bytecode (`-bc`) runs, but the debugger can't follow it; it tells you which functions are bytecode when you start.

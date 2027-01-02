---
layout: home
title: Prog8
permalink: /prog8/
description: Debug Prog8 programs for the Commander X16 in VSCode, with breakpoints, stepping, the call stack and typed variables.
image: /Images/Prog8Icon.png
---
# Prog8

**[Install BitMagic X16 Prog8](vscode:extension/yazwh0.bitmagic-x16prog8)** opens the extension straight in VSCode. It's also on the [VSCode Marketplace](https://marketplace.visualstudio.com/items?itemName=yazwh0.bitmagic-x16prog8), and on [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16prog8) for VSCodium.

You can debug [Prog8](https://github.com/irmen/prog8) programs for the X16 in VSCode at the level of the Prog8 source: breakpoints on Prog8 lines, stepping a line at a time, the call stack of subroutines, and your variables shown with their real types. The programs are compiled with Prog8 and run on the BitMagic emulator.

It's a separate extension, *BitMagic X16 Prog8*, built on the [debugger](/debugger/). Prog8 doesn't write debug information as such, so the debugger puts it together from what the compiler leaves behind: the source lines it writes into the assembly, the assembler's listing and labels, and its dump of the variables.

## What you can do

- **Breakpoints** on Prog8 lines, with conditions (`i == 5`), hit counts and log points (`i is {i}`). A `%breakpoint` in your program stops too.
- **Step** a line at a time: into, over and out. Calls into the Prog8 library run through, or you can step into it with its source.
- **The call stack** shows each subroutine and the line it's on, nested subroutines included.
- **Variables with their real types**: signed and unsigned bytes and words, longs, floats, bools, strings (PETSCII or ISO), arrays (in pages, with split word arrays put back together), pointers and structs. Constants show their values.
- **Watches and hovers** take Prog8 expressions: `points[i].x`, `ptr^^`, `total as uword * 2`, `lsb(w)`, `len(name)`.
- **Change a variable** while stopped.
- **Stop on a `BRK`** at the Prog8 line it was on.
- **See the X16's screen** in a VSCode tab, and type into it.
- **Hover over a subroutine** (`txt.print`, or your own) for its declaration and the comments that describe it, over a variable for its type, or over a constant for its value, and press `F12` to go to it.
- **Hover over a register or ROM routine** (`cx16.VERA_CTRL`, `cbm.CHROUT`, or your own) to see its address, and with the [X16 Reference](/reference/) installed press `Ctrl+F1` to open its entry in the Programmer's Reference Guide.

Compiler errors and warnings show in the *Problems* view each time you save.

## Getting started

Prog8 needs Java 17 or later and the [64tass](https://sourceforge.net/projects/tass64/) assembler, so install those first if you haven't already. The extension finds them on your `PATH`, or you can tell it where they are in [Settings](/prog8/settings).

1. Install *BitMagic X16 Prog8* from the [VSCode Marketplace](vscode:extension/yazwh0.bitmagic-x16prog8), or from [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16prog8) for VSCodium. It installs the [BitMagic extension](/getting-started) too, if you don't have it already.
2. Open a folder with a `.p8` file.
3. Press `F5`.

The file is compiled into a `build` folder next to it, loaded into the emulator and run. If the Prog8 compiler isn't installed, the extension offers to download it. Press `F5` again without changing anything and it starts straight away, without compiling.

Here's something to try it on:

```prog8
%import textio
%zeropage basicsafe

main {
    sub start() {
        uword total
        ubyte i
        for i in 0 to 3 {
            total += square(i)   ; put a breakpoint here
        }
        txt.print_uw(total)
    }

    sub square(ubyte n) -> uword {
        return n as uword * n
    }
}
```

Put a breakpoint on the `total += square(i)` line, press `F5`, and you'll stop with `total` and `i` in the *Variables* pane. Press `F11` to step into `square`, and the call stack shows it called from `main.start`.

There's a slightly bigger example in [a project the extension can make](#creating-a-project).

## Creating a project

To start from scratch, let the extension write a project for you:

1. Run *X16 Prog8: Create X16 Prog8 Project* from the command palette (`Ctrl+Shift+P`). With no folder open, there's also a *Create X16 Prog8 Project* button in the *Explorer*.
2. Pick a folder for it, an empty one or one you've just made.
3. The folder opens, in a new window if you already had one open.

It writes these files:

| File | What it is |
| ---- | ---------- |
| `main.p8` | A small program with a struct, an array, a subroutine and a loop, to try breakpoints, stepping and the *Variables* pane on. |
| `prog8.bitmagic.json` | The [project file](/prog8/settings#the-project-file): builds and debugs `main.p8`. It opens in a settings page, where you add the SD card's files, compiler arguments and the rest. |
| `.vscode/launch.json` | A launch configuration that debugs the project. |
| `.vscode/extensions.json` | Recommends this extension and the [X16 Reference](/reference/), so VSCode offers them when someone opens the project without them. |
| `.gitignore` | Leaves the `build` folder out of git, as it's all made again on each build. |
| `cspell.json` and `.vscode/prog8-words.txt` | Prog8's words (`ubyte`, `asmsub`, `kernalsafe`, `textio` and the rest) for [Code Spell Checker](https://marketplace.visualstudio.com/items?itemName=streetsidesoftware.code-spell-checker), so it doesn't flag them. Add your own words to the list, or let its *Add to dictionary* quick fix do it. |

Files that are already there are left alone, and you're told which. Open `main.p8`, set a breakpoint and press `F5`.

The project file is as small as it can be, as settings at their default stay out of it:

```json
{
    "debugMode": {
        "package": "BitMagic.X16Prog8.Debugger",
        "settings": {
            "source": "main.p8"
        }
    }
}
```

You don't need one to debug a Prog8 file (`F5` works without), but it's where a project's [settings](/prog8/settings) go, such as extra compiler arguments or files to put on the SD card.

## Help on subroutines, variables and constants

Hover over a call to a subroutine, the library's or your own, and you see its declaration and the comments that describe it:

```prog8
txt.print("hello")    ; asmsub print(str text @ AY) clobbers(A,Y)
                      ; print zero terminated string, in PETSCII encoding, from A/Y
```

The help is the comment on the declaration's line, the comment lines that start the subroutine's body (the library's `; ---- prints a string` style), or failing those the comment lines just above it. So your own subroutines get help the same way:

```prog8
; Draws the board. Call it after clearing the screen.
sub draw_board() {
    ...
}
```

About three quarters of the library's routines have a comment like this. The rest still show their declaration, which tells you the parameters and the registers they go in.

Variables and constants work the same way. A variable shows its declaration, so its type; a subroutine's parameter says whose it is; and a constant shows its value, worked out by Prog8, which is handy when it's made from others:

```prog8
const ubyte boardOffsetX = 14
const ubyte startXpos = boardOffsetX + 3    ; hover: = 17 ($11)
uword score                                 ; hover over score anywhere: uword score
sub move(ubyte direction) { ... }           ; hover over direction: ubyte direction, a parameter of main.move
```

A variable's value while the program runs is the debugger's job: while you're debugging, its hover shows the value instead.

`F12` (*Go to Definition*, or `Ctrl+click`) on a subroutine, variable, constant, register or ROM routine opens its declaration: your own file, or the library's source. The library's comes from the copy the debugger steps into, written by `prog8c -libdump` the first time it's needed.

## Looking up registers and ROM routines

Hover over a memory-mapped variable or a ROM routine, the library's or your own, and you see its declaration and where it is:

```prog8
cx16.VERA_CTRL = 0    ; &ubyte VERA_CTRL = VERA_BASE + $0005, at $9F25
cbm.CHROUT('a')       ; extsub $FFD2 = CHROUT(ubyte character @ A), a ROM routine at $FFD2
```

With the [X16 Reference](/reference/) installed, the hover adds the guide's entry for what's at that address, and `Ctrl+F1` opens it beside your code. `cbm.CHROUT` opens the kernal's `BSOUT` (`CHROUT` is its other name), and `cx16.VERA_CTRL` opens VERA's `CTRL` register. Your own names work too:

```prog8
vera {
    &ubyte ctrl = $9F25   ; Ctrl+F1 on vera.ctrl opens VERA's CTRL register
}
```

The extension doesn't parse your source to find these, or the subroutines above; it takes them from what Prog8 writes, with the addresses already worked out and where each one is declared. So it knows them once the program has been compiled, which happens in the background when you open a program and [each time you save](/prog8/settings#compiling-when-you-save). A new declaration is there a second or two after you save.

The banked audio routines (`cx16.audio_init` and the rest) have no entries of their own in the guide, so `Ctrl+F1` on one opens a search, which finds the audio API section.

## Find out more

- [Debugging](/prog8/debugging): breakpoints, stepping, the call stack, variables and watches, and what Prog8 does that you'll notice.
- [Settings](/prog8/settings): the project file, the `launch.json` settings, the extension's own, and the tools it uses.

The debugger is made and tested with Prog8 14.0, which is what the extension downloads. Other versions may work, but the files it reads aren't a fixed format, so a newer Prog8 can change them.

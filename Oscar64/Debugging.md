---
layout: page
title: Debugging C
permalink: /oscar64/debugging
description: Breakpoints, stepping, the call stack, variables and watches for C compiled with Oscar64, and what the compiler does that you'll notice.
---
# Debugging C

This page covers what the debugger does with your C program once it's running, and the few things about Oscar64 that show up while you debug.

## Breakpoints

Click to the left of a line number to set a breakpoint. A line with no code (a blank line, a declaration without a value, a brace) moves the breakpoint to the next line that has some.

Right click a breakpoint to make it conditional:

| Kind | Example | Stops when |
| ---- | ------- | ---------- |
| Expression | `i == 5` | the C expression is true |
| Hit count | `3`, `>= 10`, `% 2` | it's been reached that many times |
| Log message | `i is {i}, p is {p->x}` | never; it writes the message to the *Debug Console* |

Breakpoints are set only where they're needed, so the program runs at full speed between them.

## Stepping

| Key | Step | Does |
| --- | ---- | ---- |
| `F10` | Over | Runs to the next line in this function. Calls run without stopping. |
| `F11` | Into | Stops at the next line anywhere, so in a function the line calls. |
| `Shift+F11` | Out | Runs until this function returns, and stops in the caller. |

Stepping into a call to your own assembler stops on its first instruction:

```c
__asm bump
{
    inc counter
    rts
}

void count(void)
{
    __asm { jsr bump }   // F11 here stops on the inc
}
```

From there you're in the debugger's normal assembly stepping. Calls into Oscar64's runtime (multiplication, division and so on) and into the kernal run through, as you rarely want to be in them.

## The call stack

Each C function on the stack shows the line it's on. Click a frame to see its locals; a recursive function has a frame for each call, each with its own values.

Frames that aren't C, such as the startup code, the runtime or the kernal, are shown greyed out, and clicking one opens the disassembly.

*Open Disassembly View* on a C frame shows the machine code for it, but the C lines aren't shown between the instructions yet, and globals appear as addresses (`lda $1de7` rather than `total`). Stepping there still goes a C line at a time; you can step single instructions once you're in your own assembler.

## Variables

The *Variables* pane has these scopes for the selected frame:

| Scope | Shows |
| ----- | ----- |
| Locals | The function's parameters, then the locals in scope at the line. |
| Statics | The function's `static` variables, if it has any. |
| Globals | Your program's globals (not the library's). |
| CPU | `A`, `X`, `Y`, `SP` and `PC`, Oscar64's stack and frame pointers (`$43` and `$45`), and the RAM bank. |

Structs and arrays expand, and a pointer expands to what it points at (a pointer to a struct straight to its members). Large arrays come in pages of 100. Right click a value and pick *Set Value* to change it, using any C expression.

*Add to Watch* works on anything in the pane, or type your own C expression in the *Watch* pane:

```c
points[i].y * 2        // arithmetic with Oscar64's 16 bit int
shape.next->x          // members through pointers
*(unsigned int *)&l    // casts
sizeof(struct Point)   // 4
total > 100 && !done   // logic, giving 1 or 0
```

Watches see globals in assembler frames too.

## Stopping on a BRK

A `BRK` in your program stops the debugger at the C line it was on, with the call stack and variables as they were. Continue, and it goes on to the X16's monitor as it would on the machine.

## Debugging several programs

With [several programs](/oscar64/settings#several-programs) in the project, the one debugged is the one in memory. The debugger sees every file the X16 loads with the kernal's `LOAD`, whether you type it or your program does:

- **One of your programs:** it's debugged from then on. Its breakpoints are set, and the others' are greyed out.
- **Anything else loaded over it:** nothing is debugged until one of your programs is loaded again.

A breakpoint in a program that isn't loaded says *Set when GAME.PRG is loaded*, and is set as soon as it is. *Stop on entry* stops at the start of each program as it's run.

The debugger recognises a program by its bytes, not its name, so a copy under another name is still debugged. A file with one of your programs' names but different bytes is most likely an old build; the *Debug Console* says so, and it isn't debugged.

This works with one program too: set `run` to `false`, put the program on the SD card, and `LOAD` and `RUN` it yourself, or from your own `AUTOBOOT.X16`.

### An example: a menu that loads the game

[`samples/menu-and-game`](https://github.com/Yazwh0/BitMagic.X16Oscar64/tree/main/samples/menu-and-game) is two programs: a menu that chooses a level and then loads and runs the game, all from its own code. Its project file lists both:

```json
{
    "debugMode": {
        "package": "BitMagic.X16Oscar64.Debugger",
        "settings": {
            "programs": [
                { "filename": "menu.c" },
                { "filename": "game.c" }
            ]
        }
    }
}
```

`F5` builds both, puts `MENU.PRG` and `GAME.PRG` on the SD card, and runs the menu. Put a breakpoint on the `score += points(level, round);` line in `game.c`. It's greyed out while the menu runs, and the debugger stops there once the menu has loaded the game, with the level the menu chose in `level`.

The menu can't just load the game, as both programs are at `$0801`: the load would overwrite the menu's code halfway through. So the menu copies a small loader to golden RAM (`$0400` to `$07FF`), which nothing loaded at `$0801` touches, and jumps to it:

```c
static const char loader[] = {
    0xa9, 0x00,       // lda #length      the name's length, filled in
    0xa2, 0x30,       // ldx #<$0430      the name
    0xa0, 0x04,       // ldy #>$0430
    0x20, 0xbd, 0xff, // jsr SETNAM
    0xa9, 0x01,       // lda #1           logical file 1
    0xa2, 0x08,       // ldx #8           the SD card
    0xa0, 0x01,       // ldy #1           load where the file's header says: $0801
    0x20, 0xba, 0xff, // jsr SETLFS
    0xa9, 0x00,       // lda #0           load rather than verify
    0x20, 0xd5, 0xff, // jsr LOAD
    0xb0, 0x03,       // bcs back         it didn't load
    0x20, 0x0d, 0x08, // jsr $080d        run it, as BASIC's SYS 2061 would
    0xa2, 0xff,       // back: ldx #$ff   the menu's calls went with its code,
    0x9a,             // txs              so start the stack again
    0x18,             // clc              warm start:
    0x4c, 0x47, 0xff, // jmp enter_basic  back to READY
};
```

The level goes to the game the same way, in a few bytes at the end of golden RAM that the load leaves alone (`shared.h`). When the game's `main` returns, the loader goes back to BASIC's `READY`.

## What Oscar64 does that you'll notice

Oscar64 is built for speed, and some of what it does shows while you debug, even at `-O0`:

- **One parameter goes in registers.** A function with a single small parameter gets it in `A` and `X`, not in memory, so after the first line there's nowhere to read it from. The *Variables* pane says "not available: passed in registers".
- **A loop's increment can move.** In `for (char i = 0; i < n; i++)` the `i++` can run before the body, so on the body's first line `i` already reads one more.
- **A line can run in pieces.** Code for one line is sometimes split up and mixed with the next. The debugger treats the pieces as one visit to the line, but you may see a step go back to a line it was just on.
- **Unused globals are left out**, so they aren't in the *Globals* scope.
- **Unions are shown as bytes**, as Oscar64 doesn't describe their members.

With optimisation (`-O1` and up) it inlines functions and keeps locals in registers, so many won't show at all and stepping jumps about. Debug with `-O0`, which is what the extension compiles with unless you say otherwise.

Bytecode functions (from `-bc`) run, but the debugger can't follow them: breakpoints in them aren't hit, and stepping goes past them. When you start, the *Debug Console* lists which of your functions are bytecode. A function marked `__native` in a bytecode build can still be debugged.

---
layout: page
title: How It Works
permalink: /remote/howitworks
description: How the remote debugger runs on a real X16, what it uses, and how breakpoints and stepping work without hardware help.
---
# How It Works

This page explains what the [remote debugger](/remote/) does on the X16, so you know what it uses and why it behaves as it does. You don't need it to use the debugger, but it helps when your program does something unusual.

## The pieces

```text
VSCode  <-- debug protocol -->  the adapter (on the PC)  <-- TCP -->  WiFi card  <-- UART -->  the X16
```

- **The extension** starts the adapter and writes SD cards. While a BitMagic workspace is open it also waits for the X16 itself, as the adapter only runs during a session: it holds the X16's connection, and hands it to the adapter when a session starts. When the session ends it lets the connection go, so the X16 dials straight back in and is held again.
- **The adapter** does the work on the PC: it builds your project with the BitMagic compiler, waits for the X16 to dial in, and turns VSCode's requests into commands for the X16.
- **The stub** is about 3.5KB of 65c02 on the X16 that answers those commands.

The X16 dials the PC, rather than the other way round, as that's what the WiFi card's modem firmware can do.

## What it uses on the X16

| What | Where | Description |
| ---- | ----- | ----------- |
| Interrupt handler | `$0342` to `$0358` on R47 and later, `$07E9` to `$07FF` on R46 and earlier | 23 bytes the vectors point at. It's in fixed RAM so it's there whatever bank is switched in. See [where the handler goes](#where-the-handler-goes). |
| The stub | `$a000` in a bank of high RAM | 63 by default, set with `x16remote.bank`. |
| Its stack | `$0100` to `$0117` | Only while stopped. The bytes there are saved and put back, so your stack isn't touched. The bottom ten bytes hold the code for reading other banks of RAM. |
| Vectors | `$0314`, `$0316`, `$0318` | IRQ, BRK and NMI all go to the handler. Only BRK is essential: IRQ is for Pause, NMI for the NMI button. |
| WiFi card | `$9fe0` to `$9fe7` | The link to the PC. |

`DEBUG.PRG` itself is only needed to start: once the debugger is running, your program can overwrite it.

## Where the handler goes

The handler is the only part of the debugger that has to be in fixed RAM, outside the banks. It's entered by the IRQ, BRK and NMI vectors, when your program's RAM bank is in, so it saves that bank and switches to the debugger's. It also holds the `brk` a finished program returns to. Everything else lives in the debugger's bank of high RAM, and the two bits that have to run outside it (getting back to your program, and reading other banks) are written into page 1 when they're needed and gone again afterwards.

Where the 23 bytes go depends on the ROM, and `DEBUG.PRG` says where when it starts (`HANDLER AT $0342, 23 BYTES`):

| ROM | Where | Why |
| --- | ----- | --- |
| R47 and later | `$0342` to `$0358` | Free, between the KERNAL's vectors and the screen editor's variables. |
| R46 and earlier | `$07E9` to `$07FF`, the top of golden RAM | The screen editor keeps a byte per screen row at `$0334` to `$0371`, and `$0200` to `$03FF` has no other room. |
| Any, with `x16remote.handlerAddress` set | wherever you say | For a program that needs the RAM it would take. Anywhere in fixed RAM from `$0200` to `$9EFF`. |

`DEBUG.PRG` reads the ROM's version from the KERNAL to choose. On R46 and earlier, a handler at `$0342` would sit in the screen editor's row table: rows would look joined, so a carriage return skips a row, and clearing or scrolling the screen would overwrite the handler. Pre-release builds of R47 count as R46 here, as some of them still have that table.

## How it stops

There are three ways into the debugger, all through the handler:

| Way in | When |
| ------ | ---- |
| `brk` | A breakpoint or a step. |
| IRQ | The UART has data, which means VSCode wants a pause. Every other IRQ goes straight on to the previous handler. |
| NMI | The NMI button. |

When it stops, the kernal has already saved the registers on the stack. The stub sends them to the PC and waits for commands. It doesn't touch VERA, so the screen and VRAM stay as your program left them; reading VRAM saves and restores VERA's address registers.

The I/O area is left alone too. The PC only asks for addresses in `$9f00` to `$9fff` that are in `ioAccess`, and never the WiFi card's, so nothing reads a register unless you've said it can.

## How breakpoints and stepping work

The CPU has no breakpoint or single step hardware, so the debugger uses `brk`:

- **A breakpoint** replaces the first byte of an instruction with `brk` (`$00`), and the stub keeps the original. While stopped, every original byte is back in place, so memory reads, the disassembly and your program only ever see the real code.
- **A step** decodes the instruction on the PC and puts a temporary `brk` wherever it can go next: both sides of a branch, the target of a `jmp` or `jsr`, or the return address for `rts`. It knows both the 65c02's instructions and the 65816's, and uses the ones for the CPU in the X16.
- **Step over** treats a `jsr` as one step, by putting the `brk` after it. A `jsr` into ROM is always stepped over, as there's nowhere to put a `brk` in ROM.
- **Continuing from a breakpoint** first steps once without stopping, so the breakpoint doesn't stop it straight away.

## On a 65816

The kernal saves more registers on a 65816 from R47, and saves them somewhere else in native mode. The stub works out which it's been left with, so `brk`, Pause and the NMI button all work in both modes:

| ROM | Emulation mode | Native mode |
| --- | -------------- | ----------- |
| R47 and later | Yes, with B, D and the data bank | Yes, with 16 bit registers |
| R46 and earlier | Yes, without B, D and the data bank | No. These ROMs crash on any interrupt in native mode, and a `brk` is one |

In native mode, there are three things to know:

- **If you move the stack**, ask the kernal to do it, as in [Move the stack safely](/cpu/65816-on-the-x16#move-the-stack-safely). The kernal needs that for any interrupt, and stopping is one. If you just use `tcs`, stopping will crash the X16.
- **On R47 itself, the NMI button doesn't work in native mode.** Its kernal doesn't save the registers for one. R48 and later do.
- **If the NMI button lands in the first few instructions of another interrupt**, the program can't carry on afterwards, as the ROM bank it was using is lost. It's rare, and the same happens with any NMI handler.

A program that finishes in native mode is put back into emulation mode, as BASIC and the debugger need it.

## When the connection drops

If the WiFi drops, the stub sees the card's `NO CARRIER` and dials again, with your program still stopped and its breakpoints intact.

Stopping a debug session is different: the program is ended first, as if it had returned. The debugger puts the stack back as it was before the program started and lets the X16 run into the handler's exit `brk`, so nothing is left part way through and the KERNAL (and so the SD card) is free. What the program changed, in memory or VERA, stays as it left it.

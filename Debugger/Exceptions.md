---
layout: page
title: Exceptions
permalink: /debugger/exceptions
description: Stop the debugger when your program does something wrong, from a failed file load to a misused SD card, or raise your own.
image: /Images/Exception-Stop.png
---
# Exceptions

An exception stops the debugger when your program does something that's probably a bug, and tells you what. Some catch things the X16 would let slide without a word, such as a `LOAD` that failed or a command the SD card quietly rejected. You can also raise your own.

## Turning them on and off

Each kind of exception is a checkbox under **Breakpoints** in VSCode's Run and Debug view, as in the screenshot [below](#what-you-see). Tick the ones you want; VSCode remembers them for the workspace.

VSCode gets the list from the debugger when a session starts, and shows the last one in between. So after an update brings a new kind of exception, it appears once you've started a session.

| Exception | On by default | Stops when |
| --------- | ------------- | ---------- |
| Code Exception | yes | your code reaches an [`.exception`](/compiler/directives#exception) |
| File IO Exception | yes | a kernal file call returns an error |
| SD Card Misuse | yes | your program sends the SD card a command while it's reading a block |
| CPU Settings | yes | on a 65816, the registers aren't the size the code was compiled for, or the kernal needs |
| BRK Hit | no | a `BRK` instruction runs |

## What you see

The debugger stops with VSCode's exception box over the line, titled with the exception's short name (`EXP`, `FIO`, `SPI`, `CPU` or `BRK`) and showing the message, and writes the message to the Debug Console too. The call stack, variables and memory are as they were at that moment, so you can look around before you carry on. Continue goes on from there, as the X16 would.

Here a `LOAD` of a file that isn't on the SD card has stopped on the line after the call. The exceptions are at the bottom of the Breakpoints panel, on the left:

![A File IO Exception: the exception box over the line after the LOAD, the message on the call stack and in the Debug Console, and the exception checkboxes in the Breakpoints panel](/Images/Exception-Stop.png)

## Code Exception

Put `.exception` on a path your program should never take. It stops the debugger there, with a message if you give one:

{% include generated/exceptions-directive.html %}

The message can include values from the machine, written as for [`.log`](/compiler/directives#log). See [`.exception`](/compiler/directives#exception) for the details. Like the other debugging directives it only affects a debug session, not the program you build, so it costs nothing on the X16.

It stops on the line after the `.exception`, before that line runs. The message is shown over the line, on the call stack and in the Debug Console:

![A Code Exception: the message over the line after the .exception, on the call stack and in the Debug Console](/Images/Exception-Code.png)

## File IO Exception

The kernal's file calls report an error by setting carry and leaving an error code in A, which is easy to forget to check. This stops when `OPEN`, `CLOSE`, `CHKIN`, `CHKOUT`, `LOAD` or `SAVE` returns with one, on the instruction after the call:

```text
LOAD returned error code 0x04 : File not found '/LEVEL.BIN'
```

`OPEN`, `LOAD` and `SAVE` name the file; `CLOSE`, `CHKIN` and `CHKOUT` give the logical file number.

## SD Card Misuse

If your program drives the SD card itself, over VERA's SPI port, it has to read the whole of a block, and its CRC, before sending the card another command. Anything but CMD12 (stop transmission) sent part way through is rejected, and the card drops the read. Your program only sees an R1 of `$04` where it expected data, which is easy to miss.

This stops just after the write that finished the command:

```text
CMD17 was sent to the SD card while it was reading a block. The card rejects it (R1 $04, illegal command) and drops the read. Only CMD12 can stop a read: finish the block and its CRC first, or send CMD12.
```

The kernal always reads whole blocks, so this only comes up for code that talks to the card directly.

## CPU Settings

This is for a 65816, where `lda #1` is two bytes or three depending on whether `A` is 8 or 16 bit. If the CPU isn't set as the compiler expected, it reads the wrong number of bytes and everything after goes astray. This stops before that happens, on the line that would have gone wrong:

```text
This is compiled for A as 16 bit, but it's 8 bit. 'rep #$20' sets it.
```

It stops at a call to a kernal routine too, if the kernal wouldn't cope. It needs 8 bit registers, the direct page at `$0000` and the stack in page 1:

```text
The kernal routine at $FFD2 needs A as 8 bit, and it's 16 bit ('sep #$20' sets it).
```

The compiler warns about most of these as you build: see [Say what a procedure needs](/compiler/65816#say-what-a-procedure-needs).

## BRK Hit

This stops when a `BRK` runs. On the X16 a `BRK` goes to the monitor, which some programs use on purpose, so it's off by default. Turn it on to catch a jump into data or a stray `$00` byte, which usually ends in a `BRK`. Continue goes on to the monitor, as it would on the machine.

## BASIC, C and Prog8

When you debug [BASIC](/basic/debugging), [C](/oscar64/debugging) or [Prog8](/prog8/debugging), those debuggers stop with an exception of their own. These always stop, and have no checkbox:

- a BASIC error, with BASIC's message, eg `?DIVISION BY ZERO ERROR IN 20` (see [Errors](/basic/debugging#errors));
- a `BRK` in a C or Prog8 program, at the line it was on;
- a breakpoint condition that can't be worked out, eg one with a syntax error, with the reason.

## From an agent

An AI agent can do the same through the [MCP server](/mcpagent): `set_exception_breakpoints` turns them on and off by their short names, `EXP`, `FIO`, `SPI`, `CPU` and `BRK`, and `get_exception_info` says which one stopped the program and why. In Copilot, [`#x16ExceptionInfo`](/mcpagent/copilottools) does the same.

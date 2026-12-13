---
layout: page
title: Writing VERA Tests
permalink: /veratest/writingtests
description: Write a test for VERA as an X16 program, or as a script of bus cycles for timing the emulator can't show.
---
# Writing VERA Tests

A test is a folder in `tests/` with a BitMagic project in it. This page shows how to write one, and the bus scripts for things the emulator can't show.

## The program

The program has two `stp`s. Before the first, set VERA up; between the two, do what's being tested.

```bmasm
import BM="bm.bmasm";

BM.X16Header();

    sei                 ; keep the kernal's interrupt handler away from VERA

    lda #$40            ; 2x scale, 320x240
    sta $9F2A
    sta $9F2B
    ; ... the rest of the set up

    stp                 ; VERA's state here is where the simulation starts

    lda #$01            ; what's being tested
    sta $9F38
    ; ...

    stp                 ; the emulator's screen here is what VERA has to match
    rts
```

The reads and writes between the two `stp`s are worked out from the emulator's instruction history, so there are a few rules:

- **Keep to simple loads and stores** for VERA's registers: `lda $9F23`, `sta $9F23`, `sta $9F20,x` and the like. Indirect addressing can't be followed.
- **No read-modify-write instructions** on VERA's registers (`inc $9F23` and so on).
- **Keep interrupts off** with `sei`.

Reads into A, X or Y are checked against what the emulator read.

## Options

Other files in the test's folder:

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `emulator.args` | text | Yes | Options for X16E. `--fxfixed` makes the emulator behave like the official one where the hardware's VERA FX has bugs, which is what a fixed VERA should match. |
| `known-bug` | text | Yes | The test shows a bug in VERA as released. The first line says what it is, the second where the fix is. Failing is then reported as `KNOWN` rather than `FAIL`. |
| `test.txt` | bus script | Yes | A bus script to run after the first `stp`, in place of the second half of the program. |

```text
steep 4bpp lines from FX line draw go straight down, or two pixels at a time going left
Fix: Yazwh0/vera-module fix-4bpp-line, X16Community/vera-module#39
```

## Bus scripts

A bus script makes CPU bus cycles directly, with real 65c02 or 65c816 timing. Use one for what the emulator can't show, such as a 65c816 making two VERA accesses on back to back cycles, or a faster CPU.

```text
w 9F25 00          # a write
r 9F23 A1          # a read: anything other than $A1 fails the test
gap 0              # no idle cycles between accesses, as a 65c816 16-bit store
w 9F23 11
w 9F24 22          # DATA1, on the very next cycle
frame frame.ppm    # draw a frame (a test.txt ends with this)
```

| Command | Description |
| ------- | ----------- |
| `w <addr> <value>` | A write cycle. The address is `9F20` to `9F3F`, or just the register, `00` to `1F`. |
| `r <addr> [<value>]` | A read cycle. With a value, it's checked. |
| `gap <n>` | Idle CPU cycles before each access. The default, 3, is the gap between two `sta abs`. |
| `idle <n>` | Idle CPU cycles. |
| `cpu <MHz>` | The CPU's clock speed. 8 by default. |
| `skew <ns>` | Move the CPU's clock against VERA's, to try every phase between the two. |
| `mark` / `at <n>` | Count CPU cycles from the mark, and wait until cycle `n`. |
| `vsync` | Wait for vsync. |
| `frame <file>` | Wait for the next whole frame, and save it. |

`sim/bench/bus.sh <snapshot> <script>` runs a script on its own, starting from a BitMagic snapshot saved from the [debugger](/debugger/) or by X16E.

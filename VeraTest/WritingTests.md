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

{% include generated/veratest-program.html %}

The reads and writes between the two `stp`s are worked out from the emulator's instruction history, so there are a few rules:

- **Keep to simple loads and stores** for VERA's registers: `lda $9f23`, `sta $9f23`, `sta $9f20,x` and the like. Indirect addressing can't be followed.
- **No read-modify-write instructions** on VERA's registers (`inc $9f23` and so on).
- **Keep interrupts off** with `sei`.

Reads into A, X or Y are checked against what the emulator read.

## Options

Other files in the test's folder:

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `emulator.args` | text | Yes | Options for X16E. `--fxfixed` makes the emulator behave like the official one where the hardware's VERA FX has bugs, which is what a fixed VERA should match. |
| `known-bug` | text | Yes | The test shows what you believe is a bug in VERA as released (your reading, not VERA's maintainers'). The first line says what it is, the second where the fix is. Failing is then reported as `KNOWN` rather than `FAIL`. |
| `emulator-differs` | text | Yes | The emulator is known to differ from VERA in this test (the first line says how), so it's only checked against a baseline. |
| `beam-sync` | empty | Yes | For when in a line something happens. VERA starts at the same place in the frame as the emulator did, and the frame compared is the one the accesses are made in, not the one after. The first `stp` should be before line 490 and the second after line 480 of the next frame. Put `--snapshot-screen-drawn` in `emulator.args`, so the emulator's screen is the frame as it drew it. |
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
| `sync <n>` | Line the CPU's cycles up with VERA's beam: wait for the first dot of line 0, start a cycle on it, then wait `n` cycles. |
| `capture` | Start capturing the next frame now, so it's one the accesses that follow are made in. `frame` then waits for it. |
| `signal <name> <value>` | Check a register inside VERA, by its name in `top.v`, such as `signal fpga_boot_image_r 2`. |
| `frame <file>` | Wait for the next whole frame, and save it. |

`sim/bench/bus.sh <snapshot> <script>` runs a script on its own, starting from a BitMagic snapshot saved from the [debugger](/debugger/) or by X16E.

---
layout: home
title: VERA Testing
permalink: /veratest/
description: Play with changes to VERA's Verilog, test the existing versions, and check emulators against the real thing, pixel for pixel. An independent project, not part of the VERA team's work.
image: /Images/VeraTestDiff.png
---
# VERA Testing

> **I am not part of the VERA team.** VERA Testing is an independent, personal project. It isn't part of, endorsed by or connected with VERA, vera-module or the Commander X16 project, and nothing here speaks for them. The tests, the `known-bug` notes and the branches on my fork ([Yazwh0/vera-module](https://github.com/Yazwh0/vera-module)) are my own work and my own opinion, not official. For anything about VERA itself, go to [X16Community/vera-module](https://github.com/X16Community/vera-module) and follow what it asks.

[BitMagic.VeraTest](https://github.com/Yazwh0/BitMagic.VeraTest) runs VERA's Verilog in simulation alongside an emulator, so you can:

- **Play with changes to VERA:** try an idea and see what it does, in simulation, then on an X16 without replacing the VERA it starts with.
- **Test the existing versions:** run the tests against any release or branch of VERA, and on real hardware.
- **Check emulators against the real thing:** the same program runs on both, and every difference shows up, pixel for pixel. BitMagic's emulator is the one supported so far.

## How it works

A test is a small X16 program, written as a BitMagic project.

1. The program runs in the emulator until it hits a `stp`. VERA's state at that point (VRAM, the palette, sprites, every register, both data ports and the FX state) is loaded into the simulated VERA.
2. The program carries on and does whatever's being tested, then hits a second `stp`.
3. The VERA reads and writes it made in between are made again on the simulated VERA, on the same CPU cycles, with the reads checked.
4. The simulated VERA draws a frame, and it's compared pixel for pixel with the emulator's screen at the second `stp`.

The simulation is the real VERA source, from [X16Community/vera-module](https://github.com/X16Community/vera-module), run with [Verilator](https://www.veripool.org/verilator/). It's fast: a test takes a few seconds.

## What you need

It runs on Linux, or WSL on Windows.

- **Verilator**, with a C++ compiler, and Python 3.
- **Yosys's `ice40/cells_sim.v`**, for the iCE40's DSP block. [OSS CAD Suite](https://github.com/YosysHQ/oss-cad-suite-build) has it.
- **BitMagic**: X16D builds the test programs and X16E runs them. From WSL, the Windows builds are fine.

VERA comes in as a git submodule, so clone with it:

```text
git clone --recurse-submodules https://github.com/Yazwh0/BitMagic.VeraTest
```

## Running the tests

```text
./veratest.sh                         # every test
./veratest.sh tests/fx_line_4bpp      # just one
```

```text
VERA: 6e8bea6 Merge pull request #32 from jburks/r47_p1
KNOWN  bitmap_1bpp_palette: 1bpp bitmap layers ignore the palette offset in H-Scroll (11:8) (153600 of 307200 pixels differ)
KNOWN  consecutive_writes: back to back accesses (65c816 16-bit loads and stores) are handled with the second access's register (17 failed reads)
PASS   fx_cache_rect
KNOWN  fx_line_4bpp: steep 4bpp lines from FX line draw go straight down, or two pixels at a time going left (3072 of 307200 pixels differ)
1 passed, 0 known bugs fixed, 3 known bugs, 0 failed
```

| Result | Meaning |
| ------ | ------- |
| `PASS` | VERA drew the same screen as the emulator, and every read was right. |
| `FAIL` | It didn't. `veratest.log` in the test's folder says how. |
| `KNOWN` | It fails, but the test is for what I believe is a bug in VERA as released (its `known-bug` file says what). This is my reading, not something VERA's maintainers have agreed to. |
| `FIXED` | A test for a known bug passes, so the VERA being tested fixes it. |

Each test's folder gets `frame.png` (what VERA drew), `reference.png` (the emulator) and `diff.png`, with matching pixels dimmed. Differences are red where only VERA drew something, green where only the emulator did, and yellow where both did but in different colours.

## Testing a change to VERA

The submodule is pinned to the current release. To test a branch, check it out in `vera` (this example is from my own fork, not official):

```text
git -C vera fetch https://github.com/Yazwh0/vera-module fix-4bpp-line
git -C vera checkout FETCH_HEAD
./veratest.sh
```

Or change the Verilog in `vera` directly: the simulation is rebuilt whenever anything in it changes.

If you want to offer a change to VERA, that's between you and vera-module's maintainers: how problems are reported and which changes are taken is entirely up to them, so check [X16Community/vera-module](https://github.com/X16Community/vera-module) and do what it asks. Results from here (simulation, timing and hardware) may help, but they aren't official.

## Example

The 4bpp line draw test, run on VERA as released. It draws 16 lines with FX line draw in 4-bit mode, in every direction. The shallow ones are right (dimmed, as they match), but the steep ones don't match the emulator. VERA's (red) come out vertical going right, and move two pixels at a time going left, where the emulator's (green) are the right diagonals.

![The 4bpp line test's diff on VERA as released](/Images/VeraTestDiff.png)

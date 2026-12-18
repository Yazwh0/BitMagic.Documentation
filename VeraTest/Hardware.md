---
layout: page
title: Building and Testing VERA on Hardware
permalink: /veratest/hardware
description: Build VERA's bitstream with Lattice Radiant, check its timing including the CPU bus, and test on a real X16.
---
# Building and Testing VERA on Hardware

Once a change passes in simulation, the next steps are building VERA's bitstream and trying it on a real X16. This page covers both.

## Building the bitstream

`synth\synth.ps1` builds VERA from the `vera` submodule with Lattice Radiant, on Windows. It works on a copy, so the submodule isn't touched, and prints a summary:

```text
PS> synth\synth.ps1 -BusTiming
Timing errors: setup 0, hold 0
clk25: worst path 37.456 ns, 26.698 MHz (needs 40 ns, 25 MHz)
LUT4s: 5074 of 5280
Bus capture, worst slack:
  rdaddr_r       setup   30.391 ns
  wraddr_r       setup   29.697 ns
  wrdata_r       hold     1.483 ns
  wrdata_r       setup   33.300 ns
```

You'll need Radiant and its licence. The free licence covers VERA's FPGA (the iCE40 UltraPlus); Lattice ties it to your PC's network card.

| Argument | Description |
| -------- | ----------- |
| `-BusTiming` | Build with the CPU bus's timing described at VERA's pins, so Radiant checks how the address and data are captured. VERA's own constraints leave that untimed. |
| `-Radiant <folder>` | Radiant's folder. The newest in `C:\lscc\radiant` by default. |
| `-Out <folder>` | Where to build. The bitstream ends up in `fpga\impl\vera_module_impl.bin` under it. |
| `-Attempts <n>` | How many times to try when place and route can't route everything. 3 by default. |

The FPGA is about 95% full, so place and route gives a slightly different result every time. Margins move by a nanosecond or two between builds of the same design, so compare a few builds rather than one.

## Testing on a real X16

`hardware/vera816.s` tests VERA on a real X16 with a 65c816: 16-bit loads and stores across pairs of VERA's registers, read back. Build it with cc65:

```text
cl65 -t cx16 -C cx16-asm.cfg -u __EXEHDR__ -o VERA816.PRG hardware/vera816.s
```

It prints the errors for each test, and leaves the results at `$0400` too. With [Remote Debugging](/remote/), the command line tool can run it over the X16's WiFi card and read VERA before and after:

```text
x16remote --io $9F20-$9F3F --script vera816.txt
```

```text
# ADDR0 and the VRAM the test uses, before and after, and the results
m $9F20 3
vm $10000 512
run VERA816.PRG
m $0400 32
vm $10000 512
q
```

Keep each `vm` read to 512 bytes or less over WiFi.

## Switching between bitstreams

VERA's flash can hold four bitstreams. With a VERA that supports it (my own, unofficial [boot-image-select](https://github.com/Yazwh0/vera-module/tree/boot-image-select) branch, not part of any VERA release), writing `$80` to `$83` to CTRL (`$9f25`) reloads VERA from image 0 to 3, and reset always comes back to image 0. That means a test build can be tried on the X16 without touching the VERA it starts with.

`hardware/veraflash` is a BitMagic program that writes the flash from the X16, through VERA's SPI registers with JP1 closed:

| Key | Description |
| --- | ----------- |
| `S` | What's in the flash. |
| `B` | Back up `$000000` to `$01ffff`, the VERA it ships with, to `VERABAK.BIN`. |
| `I` | Install, once: `VERA0.BIN` as image 0 at `$020000`, then the header at `$000000`. |
| `1`, `2`, `3` | Write `VERA1.BIN` to `VERA3.BIN` to images 1 to 3. |
| `R` | Restart VERA from an image. |

Every erase and write goes through one check that refuses anything outside what that job may change, and everything written is read back. Install is the step that matters: between erasing the first 4K and writing the header VERA wouldn't start, so don't reset until it says it's done.

The [emulator has VERA's flash](/debugger/projectfile#veras-flash) too, so you can try all of this there first.


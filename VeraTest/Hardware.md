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

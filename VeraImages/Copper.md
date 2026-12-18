---
layout: page
title: The Copper VERA, an Experiment
permalink: /veraimages/copper
description: An experimental VERA with a copper, a list of instructions run in step with the display that changes VERA's registers line by line. A what-could-have-been build to play with, not a release.
image: /Images/CopperBars.png
---
# The Copper VERA, an Experiment

> **I am not part of the VERA team.** This is my own unofficial experiment, not made, endorsed or supported by the VERA team or the Commander X16 project, and not a proposal for VERA.

What if VERA had a copper? On the Amiga, the copper was a tiny processor beside the display that changed the hardware's registers as the screen was drawn: a new colour on every line, sprites reused further down, the screen split into parts. This is a VERA with one, for you to play with.

It's an experiment, not a version of VERA. To make room for the copper I took out the composite and RGB outputs, so it only works on a VGA monitor, and it's not something to keep in your X16. Think of it as a *what could have been*.

![COPPERBARS.PRG: a sunset, three copper bars and eight sprites behind BASIC](/Images/CopperBars.png)

That's `COPPERBARS.PRG` running behind BASIC's text. The colours on every line, the bouncing bars and the sprites going round are all the copper: VERA does it all by itself, and the CPU is back at the `READY.` prompt.

It's been run on a real X16. The screenshots on this page are from a simulation of the copper VERA's Verilog, running the programs from the KERNAL's own screen.

## Why it's VGA only

VERA is an iCE40UP5K FPGA, and VERA already uses nearly all of it: with the fixes and the image selector, 2,581 of its 2,640 slices. The copper needs about 350 LUTs and 150 slices, more than twice what's left. Taking out the composite, S-video and RGB outputs frees about 180 slices, and then the copper fits, using 2,517 slices (95%).

## Download

[VERA_COPPER_48.0.199.zip](/VeraImages/files/VERA_COPPER_48.0.199.zip) has the image and three programs to try:

| File | What it is |
| ---- | ---------- |
| `VERA_48.0.199.BIN` | The copper VERA: 48.0.1 with the image selector, the fixes, and the copper, VGA only |
| `COPPERBARS.PRG` | The screenshot above: a sunset, three bouncing copper bars and 8 sprites going round, all run by the copper |
| `COPPERDEMO.PRG` | The same sunset and bars, moved by an interrupt handler instead, so they move more smoothly |
| `COPPERSKY.PRG` | A graduated sky behind the text. Its source is [below](#example-a-graduated-sky) |

To try it:

1. Install `VERA_48.0.199.BIN` as image 1, 2 or 3 with `VERAFLASH.PRG` (see [Installing a VERA Image](/veraimages/installing)). **Don't put it in image 0:** image 0 is the VERA your X16 starts with, and this one has no composite or S-video output.
2. With a VGA monitor, switch to it. `HELP` shows 48.0.199.
3. Load and run any of the programs. Each one returns to BASIC with its effect still running. Run it again to turn it off.

A reset, or switching back to image 0, brings back your usual VERA.

A few things to know about the programs:

- `COPPERBARS.PRG` leaves nothing running on the CPU, so `NEW` and `LOAD` are safe. It puts 50 frames of copper lists in VRAM (from `$00000` to `$1A837`), each pointing the copper at the next, so a bitmap `SCREEN` mode would overwrite them. It loops quickly: a full bounce in under a second.
- `COPPERDEMO.PRG` leaves an interrupt handler in the program's memory. Run it again to turn it off before `NEW` or loading anything else.
- All three change palette entry 6, BASIC's blue background, so a `COLOR` with another background colour hides them.

## How it works

The copper runs a *list* of instructions from VRAM, one 32-bit word each. Every frame, at the start of vertical blank (display line 480), it starts the list again from the top.

Most instructions write something: VERA's registers (`MOVE`), a byte of VRAM (`POKE`), or two bytes of the palette, the sprite attributes or the PSG (`POKE2`). Between them, `WAIT` holds the copper until the line you want. Any write can also say "then wait for the next line", so a list of one write per line needs no `WAIT`s at all.

A few details make it fit in beside VERA without getting in anyone's way:

- **It reads the list in VRAM's spare cycles.** The copper has the lowest priority of everything that uses VRAM, after the CPU, the layers and the sprites, so it never slows them down.
- **Its writes go in when the CPU isn't using VERA.** It uses the same path inside VERA as the CPU's writes, taking turns.
- **It never touches your CTRL, ADDR or DATA registers.** Registers are numbered with their DCSEL page, so the copper never needs to change DCSEL, and VRAM writes don't go through the data ports. Your program and the copper can both use VERA at once.
- **Line waits finish just before the line is drawn.** VERA draws each line into a buffer two lines ahead of the display. A `WAIT` for line *L* finishes at the end of the visible part of display line *L* - 2, just before VERA starts drawing line *L*. So the copper's writes land in the horizontal blank, in time for the line.

## Reference

### Control registers

The copper's registers are on DCSEL page 7 (write `$0E` to CTRL, `$9F25`).

| Register | Write | Read |
| -------- | ----- | ---- |
| `$9F29` | Bit 0: the copper on (1) or off (0) | Bit 0: on or off |
| `$9F2A` | The list's word address, bits 7:0 | The list position, bits 7:0 |
| `$9F2B` | The list's word address, bits 14:8 | The list position, bits 14:8 |

The list's *word address* is its VRAM address divided by 4: a list at `$10000` is word address `$4000`. A new address is used from the next frame. The list position reads back where the copper is up to, as a word address.

### Instructions

Each instruction is one 32-bit word, stored low byte first like everything else in VRAM. Bits 31:29 are the operation.

| Bits 31:29 | Instruction | What it does |
| ---------- | ----------- | ------------ |
| `000` | `MOVE` | Writes two registers |
| `001` | `POKE` | Writes a byte of VRAM |
| `010` | `POKE2` | Writes two bytes at an even address from `$1F000` to `$1FFFF`: the palette, the sprite attributes or the PSG |
| `011` | `WAIT` | Waits for a line, or for a position on the screen |
| `100` | `JUMP` | Carries on from another word address |
| `101` | `END` | Stops until the next frame |
| `110` | `IRQ` | Raises the line interrupt |
| `111` | | Spare: skipped |

Each instruction is laid out below as its four bytes in VRAM, byte 0 first, with bits 7 to 0 of each. *Next line* means "then wait for the next line": after its writes, the copper waits until the same point on the next line. `-` bits aren't used; write them as 0.

#### MOVE

Writes value A to register A, then value B to register B (see [register numbers](#register-numbers)). A register number from 0 to 5 isn't written.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">Value B</td></tr>
<tr><td>1</td><td colspan="2">Value A (1:0)</td><td colspan="6">Register B</td></tr>
<tr><td>2</td><td colspan="2">Register A (1:0)</td><td colspan="6">Value A (7:2)</td></tr>
<tr><td>3</td><td>0</td><td>0</td><td>0</td><td>Next line</td><td colspan="4">Register A (5:2)</td></tr>
</table>

#### POKE

Writes the byte to the VRAM address.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">Byte</td></tr>
<tr><td>1</td><td colspan="8">VRAM address (7:0)</td></tr>
<tr><td>2</td><td colspan="8">VRAM address (15:8)</td></tr>
<tr><td>3</td><td>0</td><td>0</td><td>1</td><td colspan="3">-</td><td>Next line</td><td>VRAM address (16)</td></tr>
</table>

#### POKE2

Writes the first byte to the address and the second to the address + 1. The address is `$1F000` + 2 × this field, so it's even, from `$1F000` to `$1FFFE`: the palette, the sprite attributes and the PSG.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">First byte</td></tr>
<tr><td>1</td><td colspan="8">Second byte</td></tr>
<tr><td>2</td><td colspan="8">Address (8:1)</td></tr>
<tr><td>3</td><td>0</td><td>1</td><td>0</td><td>-</td><td>Next line</td><td colspan="3">Address (11:9)</td></tr>
</table>

#### WAIT

Without *Beam*, waits until *Line* is about to be drawn (see [timing](#timing)). With *Beam*, waits until the display reaches *Line* and *Dot* exactly.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">Dot (7:0)</td></tr>
<tr><td>1</td><td colspan="6">Line (5:0)</td><td colspan="2">Dot (9:8)</td></tr>
<tr><td>2</td><td colspan="3">-</td><td>Beam</td><td>-</td><td colspan="3">Line (8:6)</td></tr>
<tr><td>3</td><td>0</td><td>1</td><td>1</td><td colspan="5">-</td></tr>
</table>

#### JUMP

Carries on from the word address (the VRAM address / 4).

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">Word address (7:0)</td></tr>
<tr><td>1</td><td>-</td><td colspan="7">Word address (14:8)</td></tr>
<tr><td>2</td><td colspan="8">-</td></tr>
<tr><td>3</td><td>1</td><td>0</td><td>0</td><td colspan="5">-</td></tr>
</table>

#### END

Stops until the next frame.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">-</td></tr>
<tr><td>1</td><td colspan="8">-</td></tr>
<tr><td>2</td><td colspan="8">-</td></tr>
<tr><td>3</td><td>1</td><td>0</td><td>1</td><td colspan="5">-</td></tr>
</table>

#### IRQ

Raises the line interrupt: sets bit 1 of ISR (`$9F27`), which interrupts the CPU if bit 1 of IEN (`$9F26`) is set. Clear it by writing 2 to ISR, as usual.

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8">-</td></tr>
<tr><td>1</td><td colspan="8">-</td></tr>
<tr><td>2</td><td colspan="8">-</td></tr>
<tr><td>3</td><td>1</td><td>1</td><td>0</td><td colspan="5">-</td></tr>
</table>

### Register numbers

`MOVE` names registers by number, with the DCSEL page included, so the copper reaches registers on any page without changing DCSEL.

| Number | Register |
| ------ | -------- |
| 0 to 5 | None: no write. Use these to write only one register, or none (`MOVE` with both 0 just waits for the next line if bit 28 is set) |
| 6 to 31 | `$9F26` to `$9F3F` (IEN to SPI_CTRL), with `$9F29` to `$9F2C` on DCSEL page 0 (DC_VIDEO, DC_HSCALE, DC_VSCALE, DC_BORDER) |
| 32 to 63 | `$9F29` to `$9F2C` on DCSEL page *n*: register 32 + 4 × *n* + (0 to 3) |

For example, `$9F29` on DCSEL page 1 (DC_HSTART) is register 36, and the copper's own list address, `$9F2A` and `$9F2B` on page 7, is registers 61 and 62. A list can set the address of the next frame's list, which is how `COPPERBARS.PRG` plays 50 frames in a loop without the CPU.

### Timing

- **The list starts at display line 480,** the start of vertical blank. Instructions before the first `WAIT` run in vertical blank, so they're in place for lines 0 and 1.
- **`WAIT` for line *L*** (bit 20 clear) finishes at dot 639 of display line *L* - 2, just before VERA starts drawing line *L*. It works for lines 2 to 479; use the instructions before the first `WAIT` for lines 0 and 1.
- **Layer, scroll and sprite changes** made after a `WAIT` for line *L* show from line *L* exactly.
- **The palette and the border** are used as the screen is drawn rather than ahead of it, so a change after a `WAIT` for line *L* shows a line earlier, from line *L* - 1. Wait for *L* + 1 to change them at line *L*.
- **"Then wait for the next line"** waits until the same point in the next line: one write per line in a row gives one change per line.
- **A beam `WAIT`** (bit 20 set) finishes when the display reaches that line and dot exactly. Dots 0 to 639 are visible and 640 to 799 are horizontal blank. Use it to change a colour part way along a line.

## Example: a graduated sky

This is the source of `COPPERSKY.PRG`, the sky in the screenshot below. Build it with BitMagic like any other `.bmasm` file.

The copper list is built when the program is assembled. There's a C# method for each copper instruction, `Move`, `Poke`, `Poke2`, `Wait`, `Jump`, `End` and `Irq`, and each writes its instruction's word as `.byte`s. The list at the end calls them, passing each line's sky colour straight in, so the colours need no table of their own. All the program does at run time is copy the list into VRAM and turn the copper on. Copy the methods into your own programs to build lists the same way.

![COPPERSKY.PRG: a graduated sky behind BASIC](/Images/CopperSky.png)

{% include generated/copper-coppersky.html %}

## The source

The copper VERA is the `copper-vga` branch of [Yazwh0/vera-module](https://github.com/Yazwh0/vera-module/tree/copper-vga), and the copper itself is [`fpga/source/copper.v`](https://github.com/Yazwh0/vera-module/blob/copper-vga/fpga/source/copper.v). It's been tested on an X16, and in simulation of VERA's Verilog with [VeraTest](https://github.com/Yazwh0/BitMagic.VeraTest): every instruction, the timing on every line, and all of VeraTest's other tests, which give the same results as without the copper (apart from the TV outputs, which are gone).

---
layout: page
title: The Copper VERA, an Experiment
permalink: /veraimages/copper
description: An experimental VERA with a copper, a list of instructions run in step with the display that changes VERA's registers line by line. A what-could-have-been build to play with, not a release.
image: /Images/CopperBars.png
---
# The Copper VERA, an Experiment

What if VERA had a copper? On the Amiga, the copper was a tiny processor beside the display that changed the hardware's registers as the screen was drawn: a new colour on every line, sprites reused further down, the screen split into parts. This is a VERA with one, for you to play with.

It's an experiment, not a version of VERA. To make room for the copper I took out the composite and RGB outputs, so it only works on a VGA monitor, and it's not something to keep in your X16. Think of it as a *what could have been*.

![COPPERBARS.PRG: a sunset, three copper bars and eight sprites behind BASIC](/Images/CopperBars.png)

That's `COPPERBARS.PRG` running behind BASIC's text. The colours on every line, the bouncing bars and the sprites going round are all the copper: VERA does it all by itself, and the CPU is back at the `READY.` prompt.

The screenshots on this page are from a simulation of the copper VERA's Verilog, running the programs from the KERNAL's own screen.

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

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">Value B</td></tr>
<tr><td>1</td><td colspan="2" align="center">Value A (1:0)</td><td colspan="6" align="center">Register B</td></tr>
<tr><td>2</td><td colspan="2" align="center">Register A (1:0)</td><td colspan="6" align="center">Value A (7:2)</td></tr>
<tr><td>3</td><td align="center">0</td><td align="center">0</td><td align="center">0</td><td align="center">Next line</td><td colspan="4" align="center">Register A (5:2)</td></tr>
</table>

#### POKE

Writes the byte to the VRAM address.

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">Byte</td></tr>
<tr><td>1</td><td colspan="8" align="center">VRAM address (7:0)</td></tr>
<tr><td>2</td><td colspan="8" align="center">VRAM address (15:8)</td></tr>
<tr><td>3</td><td align="center">0</td><td align="center">0</td><td align="center">1</td><td colspan="3" align="center">-</td><td align="center">Next line</td><td align="center">VRAM address (16)</td></tr>
</table>

#### POKE2

Writes the first byte to the address and the second to the address + 1. The address is `$1F000` + 2 × this field, so it's even, from `$1F000` to `$1FFFE`: the palette, the sprite attributes and the PSG.

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">First byte</td></tr>
<tr><td>1</td><td colspan="8" align="center">Second byte</td></tr>
<tr><td>2</td><td colspan="8" align="center">Address (8:1)</td></tr>
<tr><td>3</td><td align="center">0</td><td align="center">1</td><td align="center">0</td><td align="center">-</td><td align="center">Next line</td><td colspan="3" align="center">Address (11:9)</td></tr>
</table>

#### WAIT

Without *Beam*, waits until *Line* is about to be drawn (see [timing](#timing)). With *Beam*, waits until the display reaches *Line* and *Dot* exactly.

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">Dot (7:0)</td></tr>
<tr><td>1</td><td colspan="6" align="center">Line (5:0)</td><td colspan="2" align="center">Dot (9:8)</td></tr>
<tr><td>2</td><td colspan="3" align="center">-</td><td align="center">Beam</td><td align="center">-</td><td colspan="3" align="center">Line (8:6)</td></tr>
<tr><td>3</td><td align="center">0</td><td align="center">1</td><td align="center">1</td><td colspan="5" align="center">-</td></tr>
</table>

#### JUMP

Carries on from the word address (the VRAM address / 4).

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">Word address (7:0)</td></tr>
<tr><td>1</td><td align="center">-</td><td colspan="7" align="center">Word address (14:8)</td></tr>
<tr><td>2</td><td colspan="8" align="center">-</td></tr>
<tr><td>3</td><td align="center">1</td><td align="center">0</td><td align="center">0</td><td colspan="5" align="center">-</td></tr>
</table>

#### END

Stops until the next frame.

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">-</td></tr>
<tr><td>1</td><td colspan="8" align="center">-</td></tr>
<tr><td>2</td><td colspan="8" align="center">-</td></tr>
<tr><td>3</td><td align="center">1</td><td align="center">0</td><td align="center">1</td><td colspan="5" align="center">-</td></tr>
</table>

#### IRQ

Raises the line interrupt: sets bit 1 of ISR (`$9F27`), which interrupts the CPU if bit 1 of IEN (`$9F26`) is set. Clear it by writing 2 to ISR, as usual.

<table>
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>0</td><td colspan="8" align="center">-</td></tr>
<tr><td>1</td><td colspan="8" align="center">-</td></tr>
<tr><td>2</td><td colspan="8" align="center">-</td></tr>
<tr><td>3</td><td align="center">1</td><td align="center">1</td><td align="center">0</td><td colspan="5" align="center">-</td></tr>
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

This is the source of `COPPERSKY.PRG`, the sky in the screenshot below. It writes a list that sets palette entry 6, BASIC's background colour, on every line, starts the copper, and returns to BASIC. The colours are worked out when it's built, by the C# at the top. Build it with BitMagic like any other `.bmasm` file.

![COPPERSKY.PRG: a graduated sky behind BASIC](/Images/CopperSky.png)

```bmasm
import BM="bm.bmasm";

// COPPERSKY: a graduated sky behind BASIC's text, from the copper. Needs the copper VERA.
// Run it to turn it on, and again to turn it off.
//
// The copper list goes at VRAM $10000. It sets palette entry 6 (the screen's blue) on every line:
//   POKE2  palette entry 6 = line 0's colour (in vertical blank, so it's there from the top)
//   WAIT   line 2
//   POKE2  palette entry 6 = the line's colour, then wait for the next line     (x 478, lines 2 to 479)
//   END

// the sky's colour on each line, 12-bit $0RGB: deep blue at the top, through blue to a pale glow at the bottom,
// dithered a line at a time to hide the steps between colours
int Sky(int line)
{
    (double, double, double)[] stops = { (0, 0, 4), (1, 4, 12), (4, 9, 15), (15, 12, 9) };
    int[] at = { 0, 200, 380, 479 };
    var i = 0;
    while (i < at.Length - 2 && line > at[i + 1]) i++;
    var f = (line - at[i]) / (double)(at[i + 1] - at[i]);
    var dither = new[] { -0.375, 0.125, -0.125, 0.375 }[line & 3];
    var (r0, g0, b0) = stops[i]; var (r1, g1, b1) = stops[i + 1];
    int Mix(double a, double b) => Math.Clamp((int)Math.Round(a + (b - a) * f + dither), 0, 15);
    return (Mix(r0, r1) << 8) | (Mix(g0, g1) << 4) | Mix(b0, b1);
}

BM.X16Header();
    jmp main

.const ADDR_L $9f20
.const ADDR_M $9f21
.const ADDR_H $9f22
.const DATA0 $9f23
.const CTRL $9f25

.segment ZP $22 $2f
    .padvar ushort lo_p         ; into sky_lo
    .padvar ushort hi_p         ; into sky_hi
    .padvar ushort count
.endsegment

.proc main
    ; the copper's registers are on DCSEL 7: if it's on, turn it off
    lda #$0e
    sta CTRL
    lda $9f29
    and #$01
    beq turn_on

    stz $9f29               ; copper off
    stz CTRL
    lda #$0c                ; palette entry 6 back to BASIC's blue, $00A
    sta ADDR_L
    lda #$fa
    sta ADDR_M
    lda #$11                ; increment 1, bank 1
    sta ADDR_H
    lda #$0a
    sta DATA0
    stz DATA0
    rts

.turn_on:
    stz CTRL
    sei                     ; so the KERNAL's interrupt doesn't move ADDR0 while we write

    ; the list, through DATA0, from VRAM $10000
    stz ADDR_L
    stz ADDR_M
    lda #$11                ; increment 1, bank 1
    sta ADDR_H

    ; POKE2 palette entry 6, line 0's colour
    lda sky_lo
    sta DATA0
    lda sky_hi
    sta DATA0
    lda #$06                ; $1FA0C >> 1 = $FD06: $506 in bits 26:16, opcode 010 in 31:29
    sta DATA0
    lda #$45
    sta DATA0

    ; WAIT line 2: the line in bits 18:10, opcode 011
    stz DATA0
    lda #2 << 2
    sta DATA0
    stz DATA0
    lda #$60
    sta DATA0

    ; lines 2 to 479: POKE2 palette entry 6, then wait for the next line (bit 27)
    lda #<(sky_lo + 2)
    sta lo_p
    lda #>(sky_lo + 2)
    sta lo_p+1
    lda #<(sky_hi + 2)
    sta hi_p
    lda #>(sky_hi + 2)
    sta hi_p+1
    lda #<478
    sta count
    lda #>478
    sta count+1
.line:
    lda (lo_p)
    sta DATA0
    lda (hi_p)
    sta DATA0
    lda #$06
    sta DATA0
    lda #$4d                ; $45 with bit 27 set: then wait for the next line
    sta DATA0
    inc lo_p
    bne lo_ok
    inc lo_p+1
.lo_ok:
    inc hi_p
    bne hi_ok
    inc hi_p+1
.hi_ok:
    lda count
    bne count_low
    dec count+1
.count_low:
    dec count
    lda count
    ora count+1
    bne line

    ; END: opcode 101
    stz DATA0
    stz DATA0
    stz DATA0
    lda #$a0
    sta DATA0

    ; the copper: the list's word address ($10000 / 4 = $4000), then on. It starts at the next vertical blank
    lda #$0e                ; DCSEL 7
    sta CTRL
    stz $9f2a
    lda #$40
    sta $9f2b
    lda #$01
    sta $9f29
    stz CTRL
    cli
    rts
.endproc

.sky_lo:
for (var i = 0; i < 480; i++)
{
    .byte @(Sky(i) & 0xff)
}
.sky_hi:
for (var i = 0; i < 480; i++)
{
    .byte @(Sky(i) >> 8)
}
```

## The source

The copper VERA is the `copper-vga` branch of [Yazwh0/vera-module](https://github.com/Yazwh0/vera-module/tree/copper-vga), and the copper itself is [`fpga/source/copper.v`](https://github.com/Yazwh0/vera-module/blob/copper-vga/fpga/source/copper.v). It's been tested in simulation of VERA's Verilog with [VeraTest](https://github.com/Yazwh0/BitMagic.VeraTest): every instruction, the timing on every line, and all of VeraTest's other tests, which give the same results as without the copper (apart from the TV outputs, which are gone).

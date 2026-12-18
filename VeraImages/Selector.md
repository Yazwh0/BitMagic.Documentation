---
layout: page
title: How the Image Selector Works
permalink: /veraimages/selector
description: How a VERA with the image selector switches between images in its flash, the flash layout and boot table, and how to switch from your own programs.
---
# How the Image Selector Works

> **I am not part of the VERA team.** The image selector is my own unofficial change to VERA, not part of any VERA release, and isn't endorsed or supported by the VERA team or the Commander X16 project.

VERA is a Lattice iCE40UP5K FPGA. It has no design of its own when it's powered: it loads one, its *image* (a bitstream), from the flash chip beside it. The image selector lets a running VERA load a different image from that flash, so one X16 can carry several VERAs and change between them without a programmer or a reset.

## Reloading, before the selector

VERA has always been able to reload itself. Writing CTRL (`$9F25`) with bit 7 set triggers the iCE40's *warm boot*: the FPGA stops, and loads an image again from the flash. In VERA as released, it asks for image 0 every time, so it reloads the same VERA, which is no different from a reset.

## What the selector adds

The iCE40's warm boot takes an image number from 0 to 3. The selector passes it on from CTRL: when bit 7 is written, bits 1 and 0 say which image to load.

| Write to `$9F25` | Loads |
| ---------------- | ----- |
| `$80` | Image 0 |
| `$81` | Image 1 |
| `$82` | Image 2 |
| `$83` | Image 3 |

Bits 1 and 0 were already there, as part of DCSEL and ADDRSEL, but they don't matter when bit 7 is set, since VERA is about to reload. So nothing that worked before changes: writing `$80` still reloads image 0.

The change is a few lines in `top.v`. It's on the [boot-image-select](https://github.com/Yazwh0/vera-module/tree/boot-image-select) branch of Yazwh0/vera-module, and in each build with the selector on the [VERA images](/veraimages/) page.

## Where the images are

The FPGA finds images through a **boot table** at the start of the flash: five entries of 32 bytes, each saying where an image starts.

| Entry | Address | Used |
| ----- | ------- | ---- |
| Power on | `$000000` | At power on, and when the X16 is reset |
| Image 0 | `$000020` | Reload with `$80` |
| Image 1 | `$000040` | Reload with `$81` |
| Image 2 | `$000060` | Reload with `$82` |
| Image 3 | `$000080` | Reload with `$83` |

Only the boot table's place is fixed by the FPGA. Where the images go is my choice. `VERAFLASH.PRG` puts each in its own 128K, leaving room for an image (about 102K):

| Address | Contents |
| ------- | -------- |
| `$000000` | The boot table. Power on and image 0 both point to `$020000`. |
| `$020000` | Image 0, the VERA the X16 starts with |
| `$040000` | Image 1 |
| `$060000` | Image 2 |
| `$080000` | Image 3 |

Each entry is the iCE40's own format, as Lattice's `icemulti` makes it. For an image at `$hh0000`:

```text
7E AA 99 7E 92 00 00 44 03 hh 00 00 82 00 00 01 08 00 00 00 00 00 00 00 00 00 00 00 00 00 00 00
```

What those bytes mean is in [What the FPGA does](#what-the-fpga-does), below.

## What the FPGA does

### The sync word

The iCE40's configuration engine reads the flash as one continuous stream, and throws every byte away until it sees the 32-bit pattern `7E AA 99 7E`, the sync word. Only after that does it treat bytes as commands. So padding, `FF`s and comments before an image are harmless.

After the sync word, each command starts with a byte that holds the opcode in its high nibble and the length of what follows in its low nibble: `44` is opcode 4 with 4 bytes, `01` is opcode 0 with 1 byte.

### At power on

1. The X16 releases VERA's reset at power on, and when its reset button is pressed. The FPGA finds it's in SPI master mode, so it drives the flash itself: it wakes the flash up and reads from `$000000`, clocking bytes in continuously.
2. It looks for the sync word. With the boot table installed, that's the first 4 bytes.
3. It runs the power on entry's commands:

   | Bytes | Opcode | Meaning |
   | ----- | ------ | ------- |
   | `7E AA 99 7E` | | The sync word: what follows are commands |
   | `92 00 00` | 9, 2 bytes | Boot flags of 0: don't use the cold boot select pins |
   | `44 03 02 00 00` | 4, 4 bytes | The boot address: `03` is the SPI command to read it with (a plain Read), then the 24-bit address, `$020000` |
   | `82 00 00` | 8, 2 bytes | Bank offset 0 |
   | `01 08` | 0, 1 byte | `08`: reboot, starting again from the boot address |

   The rest of the 32 bytes are zeros, which aren't read.
4. It reads from `$020000` and looks for the sync word again, at the start of image 0.
5. It runs the image's commands:
   - `01 05` resets the CRC;
   - the clock frequency, and the size of the banks it loads;
   - `01 01` loads the logic (CRAM), and `01 03` the block RAM, a bank at a time;
   - `22 hh hh` checks a CRC-16 over everything since `01 05` (polynomial `$1021`, starting from `$FFFF`). A wrong CRC stops it there, with VERA not running.
   - `01 06` wakes the design up: it starts running, and the FPGA's CDONE pin goes high.

So the FPGA doesn't search for image 0. It reads from address 0, and the boot table tells it where to go.

### A warm boot

The design reloads the FPGA through the iCE40's WARMBOOT block. When its BOOT input rises, the engine reads the image number n from its S1 and S0 inputs, and starts reading at `$20 × (n + 1)`: `$20`, `$40`, `$60` or `$80`, the entries for images 0 to 3. From there it's the same as at power on: find the sync word, run the entry's commands, and jump to the image.

The selector does no more than connect CTRL's bits 1 and 0 to S1 and S0. VERA as released ties them to 0.

The boot table is five small command lists, 32 bytes apart. The FPGA fixes where they are; what's in them says where the images are, so the images could go anywhere.

### Why the Commander X16's VERA works without a boot table

The Commander X16 team writes VERA's flash with the bitstream file as it comes out of Lattice's tools, starting at `$000000`, with no boot table. That file doesn't start with the sync word: it opens with a description of the build, a comment (`FF 00`, then text such as the tool and the date, then `00 FF`). The configuration engine doesn't read comments, or anything else, before a sync word: it discards every byte until it has seen `7E AA 99 7E`, and the comment contains no sync word, so it's passed over like padding. On my X16 the sync word comes after the comment, at `$26`. At power on the engine reads from `$00`, discards the comment, finds the sync word at `$26`, and loads the VERA that follows.

The same thing makes VERA's reset bit work. Writing `$80` to CTRL warm boots image 0, which starts reading at `$20`: part way through the comment, but still before the sync word, so the rest of the comment is discarded and the engine finds the same sync word at `$26`. Nothing about that was designed for warm booting: it works because the comment happens to be longer than `$20` bytes. Images 1 to 3 would start reading at `$40` to `$80`. That's inside the VERA's own commands, after the file's only sync word, so there's nothing for the engine to find, and no image loads. That's why the boot table is needed for images 1 to 3, and why `VERAFLASH.PRG` writes a copy of the VERA that's there to image 0 before installing it, so the X16 starts the same VERA as before.

It's the layout of the flash that matters here, not which VERA is running: the design only decides which entry is read. VERA as released always asks for image 0, so it always reads from `$20`; one with the selector reads from `$20` to `$80`.

| Flash | VERA running | Writing `$80` | Writing `$81` to `$83` |
| ----- | ------------ | ------------- | ---------------------- |
| Commander X16's (no boot table) | As released | Reads from `$20`, finds the sync word at `$26`: the same VERA again | Loads image 0: the selector bits aren't connected |
| Commander X16's (no boot table) | With the selector | The same | Reads after the only sync word, so no image loads: the screen stays blank until a reset |
| With the boot table | As released | `$20` is image 0's entry: jumps to `$020000` | Loads image 0 |
| With the boot table | With the selector | Jumps to image 0 at `$020000` | Jumps to image 1, 2 or 3 |

### Sources

- The sync word, the command format, and loading the logic and block RAM: [Project IceStorm](https://prjicestorm.readthedocs.io/en/latest/format.html)'s description of the bitstream.
- The boot table entries (`92`, `44`, `82` and `01 08`), and where warm boots start reading: Lattice's `icemulti`, which writes them, and my X16, which switches with them.
- The CRC: checked against three real VERA bitstreams.
- How the iCE40 reads the flash at power on, and that `03` in the boot address is the read command: Lattice's iCE40 programming and configuration guide (TN1248) and `icemulti`. I haven't checked these against the hardware.

## After a reload

A reload is the FPGA starting again, so everything in VERA is back to how it is at power on: the screen mode, layers, palette, sprites and audio, and VERA's interrupts are off. Don't count on anything in VRAM surviving.

It takes a moment, and VERA doesn't answer until it's done, so wait about half a second before touching it. Then set the screen up again: the KERNAL's CINT (`$FF81`) does that, and turns VERA's interrupts back on. If CINT runs too soon, it sets up a VERA that's still loading, and the keyboard stops working until a reset.

## Switching from your own program

From BASIC, to load image 2:

```text
POKE $9F25,$82:FOR I=1 TO 2000:NEXT:SYS $FF81
```

From assembly:

```text
    sei                 ; VERA's interrupts stop during the reload
    lda #$82            ; reload from image 2
    sta $9F25

    lda #10             ; wait for it to load: 256 x 256 x 10 loops, about 0.4 s at 8MHz
    sta $22
    ldx #0
    ldy #0
.wait:
    dex
    bne wait
    dey
    bne wait
    dec $22
    bne wait

    cli
    jsr $FF81           ; CINT: set the screen up again
```

A program has no way to tell whether an image is in the flash, or whether the running VERA has the selector. If the image is empty, or VERA hasn't got the selector, the screen stays blank or VERA reloads image 0: press reset to get back. My builds' version numbers end in `01` or `11` when they have the selector, so `HELP`, or reading VERA's version (DCSEL 63, `$9F29` to `$9F2C`), shows whether switching will work.

## Why reset comes back to image 0

The X16's reset button resets VERA too, and VERA reloads from the power on entry, which points to image 0. So whatever image is running, reset brings back the VERA the X16 starts with. That's what makes it safe to try a new VERA from images 1 to 3: if it doesn't work, a reset undoes it. Only writing image 0 or the boot table can stop an X16 starting, which is why `VERAFLASH.PRG` checks what it writes there first, reads it back after, and asks you not to reset until it has.

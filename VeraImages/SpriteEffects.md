---
layout: page
title: Sprite Effects, an Experiment
permalink: /veraimages/sprite-effects
description: An experimental VERA where sprites can change the layers above them, for shadows, lighting, tints and holes, worked out as the screen is drawn. A build to play with, not a release.
image: /Images/SpriteEffects.png
---
# Sprite Effects, an Experiment

> **I am not part of the VERA team.** This is my own unofficial experiment, not made, endorsed or supported by the VERA team or the Commander X16 project, and not a proposal for VERA.

What if a sprite could change the layers above it, rather than only drawing over them? A shadow that darkens the wall it passes over, a lantern that lights the bricks round it, frost that turns them icy, or a porthole cut right through the wall to the sky behind. This is a VERA that can, for you to play with.

It's an experiment, not a version of VERA. Unlike [the copper VERA](/veraimages/copper) it keeps everything VERA does, the composite and RGB outputs included, and with the effects off it behaves exactly as VERA does now. It's been run on a real X16.

![The castle demo: a shadow, frost, a lantern, stone and a porthole, moving over a castle wall](/Images/SpriteEffects.png)

That's `CASTLE.PRG`. The wall is layer 1, and the sky behind is layer 0. The five shapes are effect sprites: a soft shadow, frost, a lantern and its light, stone in a brass ring, and an iron porthole. None of them draws the wall; each one changes the wall's pixels under it. The screenshot is from a simulation of this VERA's Verilog.

## Download

[VERA_EFFECTS_48.0.198.zip](/VeraImages/files/VERA_EFFECTS_48.0.198.zip) has the image and the demo:

| File | What it is |
| ---- | ---------- |
| `VERA_48.0.198.BIN` | The sprite effects VERA: 48.0.1 with the image selector, the fixes, the [LUT savings](https://github.com/X16Community/vera-module/pull/42), and the sprite effects |
| `CASTLE.PRG` | The demo above. The sprites circle slowly round the wall; any key puts the screen back |

To try it:

1. Install `VERA_48.0.198.BIN` as image 1, 2 or 3 with `VERAFLASH.PRG` (see [Installing a VERA Image](/veraimages/installing)). Keep image 0 as the VERA your X16 starts with.
2. Switch to it. `HELP` shows 48.0.198.
3. Load and run `CASTLE.PRG`.

A reset, or switching back to image 0, brings back your usual VERA.

## What it costs

- **Logic:** about 160 LUTs (108 of them the new logic, the rest synthesis laying the design out differently), which leaves VERA at 5,114 of its 5,280 LUTs and 2,614 of its 2,640 slices. It fits because of the 73 LUTs the [LUT savings](https://github.com/X16Community/vera-module/pull/42) freed.
- **Sprite collisions, while the effects are on:** the effects use the same four bits of the sprite line buffer as the collision mask. With the effects off, collisions work as they always have.
- **No extra memory:** it uses the sprite line buffer that's already there, and the bits that were spare in it.

## How it works

VERA draws each line of the screen into line buffers a line ahead: one for each layer, and one for the sprites. Then, as the line is displayed, the *composer* reads all three at each pixel and picks the one to show.

An *effect sprite* is drawn into the sprite line buffer like any other sprite, but its pixels of colour 1 to 15 don't become sprite pixels. Each one's colour goes into four spare bits of the buffer as an *effect value*, along with the sprite's *op*. In an 8bpp effect sprite, pixels of colour 16 and up are drawn as normal, so one sprite can carry both: the lantern in the demo is normal pixels, and its light round it is effects.

As the line is displayed, the composer applies the effect to the layer's pixel before choosing what to show. It changes the palette row: bits 7:4 of the layer pixel's colour index. The colour's place in the row (bits 3:0) stays the same, so if the palette's rows hold the same art in other colours, an effect changes the colour and keeps the detail. One op, CLEAR with the value 15, makes the layer's pixel transparent instead, so whatever is below it shows through.

The effects are worked out as the line is shown, so they cost no VRAM time, follow the screen's scaling, and work on any layer mode.

## Reference

### Turning it on

The control register is on DCSEL page 8 (write `$10` to CTRL, `$9F25`). It reads back as written.

<table class="bits">
<tr><th>Reg</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td><code>$9F29</code></td><td>Effects on</td><td colspan="5">-</td><td>Layer 1</td><td>Layer 0</td></tr>
</table>

| Bit | Meaning |
| --- | ------- |
| 7 | 0 (at reset): VERA as now, collisions included. 1: effect sprites work, and sprite collisions are off |
| 1, 0 | The layers the effects apply to |

### Sprite attributes

Byte 1 of a sprite's attributes gains three bits, unused until now:

<table class="bits">
<tr><th>Byte</th><th>Bit 7</th><th>Bit 6</th><th>Bit 5</th><th>Bit 4</th><th>Bit 3</th><th>Bit 2</th><th>Bit 1</th><th>Bit 0</th></tr>
<tr><td>1</td><td>Mode</td><td>Effect</td><td colspan="2">Op</td><td colspan="4">Address (16:13)</td></tr>
</table>

With *Effect* set (and the effects on), the sprite's pixels are:

| Pixel | 4bpp sprite | 8bpp sprite |
| ----- | ----------- | ----------- |
| 0 | Transparent | Transparent |
| 1 to 15 | An effect, with that value | An effect, with that value |
| 16 to 255 | | Drawn as normal |

An effect sprite's palette offset and collision mask are ignored. Its position, size and flips work as usual. Its Z depth only has to be more than 0, as for any sprite that's shown, and it applies to its normal pixels.

### The ops

| Op | Name | The layer pixel's row becomes |
| -- | ---- | ----------------------------- |
| `00` | ADD | row + value, the value signed (1 to 7 lighter, 8 to 15 darker by 8 to 1), held between 0 and 15 |
| `01` | XOR | row ^ value |
| `10` | REPLACE | value |
| `11` | CLEAR | row & ~value. **With the value 15, a hole:** the layer's pixel is transparent |

- **Layer pixels of colour 0 stay transparent:** an effect only changes pixels that are drawn.
- **Where effect sprites overlap,** the lower-numbered sprite's effect wins, as for normal sprites of the same Z depth.
- **The layers are composed in the usual order** after the effect: background, sprites at Z1, layer 0, sprites at Z2, layer 1, sprites at Z3. A hole in layer 1 shows sprites at Z2, then layer 0, then sprites at Z1, then the background.

## The castle demo

Here's `CASTLE.PRG` running. Each sprite circles slowly round its own place on the wall, and they overlap as they go:

<video src="/Images/SpriteEffects.mp4" autoplay loop muted playsinline controls width="640">The castle demo, the five effect sprites moving over the wall</video>

The video is drawn by a model of the effects from the demo's own VRAM. Its first frame matches the simulated VERA's pixel for pixel, and the demo has been run on an X16.

### How the colours change

The demo draws the wall in palette row 4, and keeps copies of it in other colours in the rows the effects move it to. An effect only changes the row (bits 7:4 of the colour index), so each wall pixel moves straight up or down its column to the same place in another row:

![The castle palette: row 4 is the wall, and each effect moves it to another row](/Images/SpriteEffectsPalette.png)

| Sprite | Effect | Op and value | The wall's row 4 becomes |
| ------ | ------ | ------------ | ------------------------ |
| 1 | A soft shadow | ADD -1 at the edge, -2 in the centre | Rows 3 and 2, darker |
| 2 | Frost | REPLACE 12 | Row 12, icy blues |
| 3 | A lantern's light (the lantern is normal pixels) | ADD +1 at the edge to +4 in the centre | Rows 5 to 8, warmer and brighter |
| 4 | Stone (the brass ring is normal pixels) | XOR 4 | Row 0, greys |
| 5 | A porthole (the iron frame is normal pixels) | CLEAR 15 | A hole: the sky shows through |

The effects are on for layer 1 only, so the sky is never changed.

## Example

Turning the effects on for layer 1, and making sprite 1 a shadow that darkens by one row with ADD -1. Its image is the shadow's shape, in colour 15 (-1) where it should darken and 0 elsewhere:

```asm
    ; effects on, for layer 1 (DCSEL 8)
    lda #8 << 1
    sta CTRL
    lda #%10000010          ; effects on, layer 1
    sta $9F29
    stz CTRL

    ; sprite 1's byte 1 ($1FC09): 4bpp, an effect sprite, ADD, image at $1E000 (address bits 16:13 = %1111)
    lda #$09
    sta ADDRx_L
    lda #$fc
    sta ADDRx_M
    lda #$01
    sta ADDRx_H
    lda #%0_1_00_1111       ; mode 0, effect, op 00 (ADD), address 16:13
    sta DATA0
```

The rest of the sprite's attributes (its address low byte, position, Z depth and size) are set as for any sprite.

## The source

The sprite effects VERA is the `sprite-effects` branch of [Yazwh0/vera-module](https://github.com/Yazwh0/vera-module/tree/sprite-effects). The changes are in `fpga/source/graphics/sprite_renderer.v`, `fpga/source/graphics/composer.v` and `fpga/source/top.v`. The demo's source is [`hardware/castle`](https://github.com/Yazwh0/BitMagic.VeraTest/tree/main/hardware/castle) in VeraTest.

It's been tested on an X16, and in simulation of VERA's Verilog with [VeraTest](https://github.com/Yazwh0/BitMagic.VeraTest): with the effects off, all of VeraTest's tests give the same results as before, and with them on, the demo's frame matches a model of the effects pixel for pixel.

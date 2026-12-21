---
layout: page
title: How VERA Draws the Screen
permalink: /emulator/vera-rendering
description: "How VERA draws each line, how it shares VRAM between the layers, the sprites and the CPU, and how the sprite budget works: what uses it up and what happens when it runs out."
image: /Images/SpriteBudgetScreen.png
---
# How VERA Draws the Screen

VERA doesn't draw the screen straight from VRAM as the beam goes. It draws each line a line ahead into a buffer, against the clock, and how much it can fit in that time is what decides how many sprites you can have on a line and when a layer falls behind. This page explains how it all works, so you can see why the screen looks the way it does and plan around the limits.

Everything here was measured from VERA's own Verilog with [VERA Testing](/veratest/) and checked on a real X16. BitMagic's emulator draws the screen the same way.

## A line at a time

VERA's VGA output is 800 dots a line and 525 lines, at 25MHz: 640 dots of each line and 480 lines are visible, and the rest is blanking. Everything inside VERA runs off the same 25MHz clock, so a dot is a clock.

Each layer and the sprites have two line buffers. While the composer shows one line from one set of buffers, the two layer renderers and the sprite renderer draw the next line into the other set. At the end of the line they swap:

![One line: the composer shows line y from buffer A while the renderers draw line y + 1 into buffer B, then they swap](/Images/VeraLine.png)

So nothing you see is drawn from VRAM as the beam passes it. A line is drawn in the 800 clocks before it's shown, and what matters is whether everything fits in that time.

- The renderers start on dot 2 of each line, just after the swap.
- The layers draw 640 pixels, a pixel a clock, and stop.
- The sprite renderer draws for 798 clocks and stops, wherever it has got to.

## What's in the line buffers

| Buffer | Each pixel holds | Cleared |
| ------ | ---------------- | ------- |
| Layer 0, layer 1 | A palette index | Never: the layer draws all 640 pixels every line |
| Sprites | A palette index, the sprite's z, and its collision mask | Once it's been shown, on dots 639 to 798, as sprites only draw where they are |

The sprite buffer keeps each pixel's z so the composer can put it between the layers, and so a later sprite can tell whether it goes in front.

## How the composer builds the picture

For each pixel inside the display area, the composer takes the top one of these that isn't colour 0, and looks it up in the palette:

![The stacking order: sprites at z 3, layer 1, sprites at z 2, layer 0, sprites at z 1, then palette colour 0](/Images/VeraLayersOrder.png)

A layer that's turned off, or sprites when they're turned off, just drop out of the stack. Outside the display area (`DC_HSTART`, `DC_HSTOP`, `DC_VSTART` and `DC_VSTOP`) it shows the border colour instead.

## Scaling

`DC_HSCALE` and `DC_VSCALE` don't change how anything is drawn into the line buffers. They change how the composer reads them back:

![At HSCALE 64 the composer reads buffer pixels 0 to 319, each twice, for the 640 dots of the screen](/Images/VeraHScale.png)

- **Across,** the composer steps through the buffer by the scale. At 2× it reads pixels 0 to 319, each twice. Sprite x and the layers' pixels are in buffer pixels, which is why a sprite's x goes up to 319 in a 320-wide mode.
- **Down,** the renderers draw the scaled line for each line of the screen. At 2× each buffer line is drawn twice, once for each screen line, so every screen line gets the full time.
- **The renderers don't know about the scale.** The layers still draw all 640 pixels at 2×, half of which are never shown, and they cost the same VRAM time as at 1×.

Once the scaled line passes 480, VERA stops drawing, and the layers show the last lines they drew until the frame ends.

## Sharing VRAM

VRAM can do one 32-bit read or write a clock. The renderers and the CPU all ask for it, and it goes in a fixed order:

1. The CPU, through `DATA0` and `DATA1` (and the fetch ahead after setting an address).
2. Layer 0.
3. Layer 1.
4. Sprites.

Whoever asks gets the data on the next clock, if no one ahead of them wanted the bus that clock. If someone did, they wait a clock and try again.

Each renderer fetches a 32-bit word at a time. How often it needs one depends on the mode:

| Mode | VRAM reads for 16 pixels |
| ---- | ------------------------ |
| 1bpp or 2bpp tiles, 8 wide | 3 |
| 1bpp or 2bpp tiles, 16 wide | 1.5 |
| 4bpp tiles, 8 wide | 3 |
| 4bpp tiles, 16 wide | 2.5 |
| 8bpp tiles, 8 wide | 5 |
| 8bpp tiles, 16 wide | 4.5 |
| 1bpp bitmap | 0.5 |
| 2bpp bitmap | 1 |
| 4bpp bitmap | 2 |
| 8bpp bitmap | 4 |
| 4bpp sprite | 2 |
| 8bpp sprite | 4 |

For tiles that's the tile data plus the map: one 32-bit read holds two map entries. A layer that's turned off doesn't ask for the bus at all, however it's set up.

## How the layers draw

Each layer renderer works through its line a word at a time: it fetches the map entries, then the tile or bitmap data, and hands the word to its pixel renderer, which writes one pixel a clock into the line buffer. While that word is being drawn, it fetches the next.

- **A layer needs at least 640 clocks a line.** It draws a pixel a clock. With fine horizontal scroll it also draws the pixels of the first tile that are off the left of the screen, up to 15 more.
- **It has a little time to spare.** A layer finishes a little after dot 640 of the 800, which leaves room for waiting on the bus.
- **The heaviest modes only just keep up.** At 8bpp with 8-wide tiles, fetching the words for 16 pixels takes 14 clocks of the 16 it takes to draw them. Every clock it waits for the bus comes out of the other 2.

Layer 1 waits for the CPU and layer 0, so 8bpp 8-wide tiles on layer 1 at 1x can fall behind. Whether they do depends on how layer 0's fetches fall against layer 1's, not just on how much layer 0 fetches. In VERA's Verilog, a 1bpp layer 0 with both layers scrolled a few pixels is enough. An 8bpp layer 0 with no scroll isn't: both layers fetch a word every 4 clocks and take turns without getting in each other's way.

When the next line starts, a layer that has fallen behind is stopped wherever it is. The pixels it didn't get to (the last two or so, at x 638 and 639) aren't drawn. The word it was part way through is drawn first on the next line, off the left of the screen, which pushes that line's own pixels a word (4 pixels at 8bpp) to the right.

## Turning layers and sprites on and off

The enable bits in `DC_VIDEO` do less than you might think. A layer's bit does two things: it lets the layer ask for VRAM, and it tells the composer to show the layer. The renderer itself never stops.

- **A layer that's off stalls.** Its renderer starts every line and asks for its first word, but never gets it, so it draws nothing. Its line buffers keep whatever it drew when it was last on, however long ago that was.
- **Turning a layer off is clean.** The composer stops showing it on the dot the write lands, and from then on it takes no VRAM time.
- **Turning a layer on part way through the screen isn't.** The composer shows it straight away, from a buffer that wasn't drawn while it was off, and the renderer only starts the line it's drawing from where it was stalled: the beginning.

Here layer 0 was on, showing an all-white bitmap, then turned off and pointed at a striped one, and turned on again part way along line 241:

![Turning layer 0 on mid-screen: the rest of line 241 is old buffer contents, line 242 is new only as far as the renderer got, and line 243 on is the new bitmap](/Images/VeraLayerOn.png)

- The rest of line 241 shows what the layer drew into that buffer the last time it was on.
- Line 242 was being drawn when the layer came on. The renderer starts from the left at that moment, so it gets as far as it can before the line ends (x 386 here) and the rest is old.
- From line 243 it's the new bitmap.

So turn layers on while the screen is blank. Line 0 is drawn during line 524, so anywhere from the VSYNC interrupt (line 480) until then is safe.

The sprites' enable bit only goes to the composer. With the sprites off, the sprite renderer still runs every line: it still fetches from VRAM, at the back of the queue, and still sets the collision bits in `ISR`. Turning the sprites on shows them straight away, already drawn. To stop the sprite renderer using VRAM, set each sprite's z to 0: then it only looks through them, a clock each, and fetches nothing.

## When a change shows

Because each line is drawn before it's shown, it matters which part of VERA uses what you change:

| What you change | Used by | Shows |
| --------------- | ------- | ----- |
| The palette, the border colour, `DC_HSCALE`, `DC_HSTART`, `DC_HSTOP`, `DC_VSTART` and `DC_VSTOP` | The composer | On the dot the write lands |
| The enable bits in `DC_VIDEO` | The composer | On the dot (with the effects above for layers) |
| `DC_VIDEO`'s output mode | The video output | On the dot, and it acts after the composer, so it catches pixels that are already on their way out |
| A layer's map base, tile base and colour depth, its coarse horizontal scroll (which tile) and its vertical scroll, and the map and tile data | The layer renderer, at each fetch | From where the renderer has got to on the line it's drawing, the next one on the screen |
| A layer's fine horizontal scroll (within a tile), and a bitmap's address | The layer renderer, when it starts a line | From the next line it starts: never part of a line |
| Sprite attributes | The sprite renderer, when it finds each sprite | From the next sprite it finds on the line being drawn: a sprite it has already started is drawn the old way all the way across |
| Sprite image data | The sprite renderer, at each fetch | From where the renderer has got to on the line being drawn |

So a change to the palette or the border is the one to use for an effect that has to land on an exact dot.

A change to a layer for line N has to land before VERA starts drawing line N, which is on dot 2 of line N - 1. What happens if it's later depends on the setting:

- **The map base, the tile base, the coarse or vertical scroll, or the data itself:** line N is split where the renderer had got to, the left of it the old way and the rest the new way. On VERA, changing layer 0's tile base part way along line 80 changed line 81, the one being drawn, from x 612.
- **The colour depth:** the same, and it also changes the word being drawn. VERA picks each pixel in the mode set at that moment, so it finishes the word in the new mode from data fetched in the old one, and a few pixels around the change come out as neither.
- **The fine horizontal scroll, or a bitmap's address:** the renderer only reads them when it starts a line, so line N is drawn the old way all the way across, and the change shows from line N + 1.

## The sprite budget

The sprite renderer has **798 clocks** a line, from dot 2 to dot 0 of the next line, the same in VGA and composite. In that time it finds the sprites on the line, fetches their pixels and writes them into the line buffer, in sprite number order. When the time runs out it stops, wherever it has got to.

Here's a test screen, `sprbudget`, on VERA. Each band is a row of sprites side by side, more than fit, and each sprite has 4-pixel stripes so you can count how far VERA got:

![Six bands of sprites, each cut off where VERA's sprite budget ran out](/Images/SpriteBudgetScreen.png)

The numbers on the right are how many pixels of each band VERA draws on a line. The rest of this section explains each one.

### How the sprite time is spent

For each sprite on the line, VERA:

1. Finds it. The sprite finder looks at one sprite a clock.
2. Starts it: 3 clocks from finding it to asking for its first word.
3. For each 32-bit word of the sprite's line: 2 clocks to fetch it, then a clock for each pixel. A word is 4 pixels at 8bpp and 8 at 4bpp.

![The first 20 clocks of a line: find, start, then fetch and draw](/Images/SpriteBudgetStart.png)

While one sprite is being drawn, the finder carries on to the next sprite on the line and waits there. When the sprite being drawn is done, the next one takes the same 3 clocks to start:

![The end of sprite 0 and the start of sprite 1](/Images/SpriteBudgetNext.png)

So a sprite costs 3 clocks plus 6 a word at 8bpp, or 10 a word at 4bpp:

| Width | 8bpp clocks | 8bpp, fit on a line | 4bpp clocks | 4bpp, fit on a line |
| ----- | ----------- | ------------------- | ----------- | ------------------- |
| 8 | 15 | 53 sprites, 424 pixels | 13 | 61 sprites, 488 pixels |
| 16 | 27 | 29 sprites, 472 pixels | 23 | 34 sprites, 553 pixels |
| 32 | 51 | 15 sprites, 500 pixels | 43 | 18 sprites, 592 pixels |
| 64 | 99 | 8 sprites, 513 pixels | 83 | 9 sprites, 614 pixels |

The pixel counts include the part of the last sprite VERA gets through before the time runs out. They're for a line where the first sprite on it is sprite 0 and the layers are off.

For example, band 1 is ten 8bpp 64-wide sprites: 8 of them take 8 × 99 = 792 clocks, and sprite 8 starts on clock 792. Its first pixel comes 5 clocks later, on clock 797, the last one: 8 × 64 + 1 = 513 pixels.

```text
8bpp, 64 wide: 64 / 4 = 16 words
clocks = 3 + 16 × (2 + 4) = 99      ; 1.55 clocks a pixel
4bpp, 64 wide: 64 / 8 = 8 words
clocks = 3 + 8 × (2 + 8) = 83       ; 1.30 clocks a pixel
```

### Sprites that aren't on the line

The finder checks one sprite a clock, so a sprite that isn't on the line, or is turned off (z of 0), costs a clock. Whether you pay for it depends on where it is:

- **Before the first sprite on the line,** it costs a clock. Nothing is being drawn yet, so the finder's time is the budget's. Band 2's sprites are 10 to 19, so it starts 10 clocks late; band 6's are after 80 others, so it loses 80 clocks, about 50 pixels.
- **Between sprites on the line,** it's free, as long as the finder gets past it while the sprite before is being drawn. Bands 3 and 4 have their sprites in alternate numbers, band 3 the even ones and band 4 the odd, and lose nothing for it: band 3 draws 502 pixels, as many as it would if its sprites were together.

### Layers and the CPU come first

Sprites are last in line for VRAM. Every time a sprite fetch asks on a clock a layer or the CPU is using, it waits a clock, and that clock comes off its budget. Here are bands 1 and 2 with 8bpp 8 × 8 tile layers turned on (all transparent, so only the sprites show):

![Bands 1 and 2 getting shorter as the layers are turned on](/Images/SpriteBudgetLayers.png)

| Band | Sprites only | Layer 0 on | Layers 0 and 1 on |
| ---- | ------------ | ---------- | ----------------- |
| 1: 10 × 8bpp 64 × 64 | 513 | 489 | 415 |
| 2: 10 × 4bpp 64 × 64 | 606 | 581 | 532 |
| 5: 40 × 8bpp 16 × 16 | 448 | 425 | 368 |
| 6: 40 × 8bpp 16 × 8 | 424 | 404 | 348 |

The layers only fetch while they're drawing, up to a little after dot 640, so the sprites have the bus to themselves for the rest of the line.

The CPU makes less difference than you might expect. With `sta DATA0` in a tight loop, a VRAM write every 9 cycles, every band drew exactly as many pixels as with nothing else on the bus.

### What gets cut off

When the time runs out, what's missing is whatever VERA hadn't got to yet. As it works through the sprites in number order:

- **It's the highest numbered sprites that lose out,** wherever they are on the screen, not the ones furthest right. Give the sprites that must always show the lowest numbers.
- **A sprite on the line costs its full time even if it's off the screen.** VERA only checks a sprite's y to decide if it's on the line, so one at x 700, or half off the left edge, still takes all its clocks.
- **Transparent pixels cost the same as any other.** A 64-wide sprite with 8 pixels showing still takes 99 clocks at 8bpp.

## The end of the line

The swap at the end of the line comes one clock before the sprite renderer stops. If it's part way through a sprite then, it draws one more pixel, into the next line's buffer:

![The last clocks of band 1's line: pixel 513 lands in the next line's buffer](/Images/SpriteBudgetLineEnd.png)

That buffer is the one that has just been shown and cleared, so the pixel stays there and shows on the line after. Every line of a cut-off band except the first is one pixel longer, and there's a lone dot under the band's end:

![The end of band 1 close up: the first line one pixel shorter, and a dot under the band](/Images/SpriteBudgetExtraPixel.png)

It only happens when the time runs out mid-sprite. Bands 5 and 6 run out between fetches, so they have no extra pixel.

The extra pixel's depth test is odd too. VERA compares it with what's in the new buffer at x 640 (at 1:1 scale), not at its own x, because of how the two buffers' RAMs swap over. Sprites drawn off the right of the screen are written there and never cleared, so now and then the extra pixel loses that test and doesn't appear. It also counts for collisions like any other pixel.

## Getting the most from it

- **Use 4bpp sprites where you can:** 1.30 clocks a pixel for a 64-wide sprite against 1.55 at 8bpp.
- **Use wide sprites rather than many narrow ones:** each sprite costs 3 clocks to start, so 8 × 8 sprites spend a fifth of their time starting.
- **Put the sprites you need first.** They're drawn in number order, so the ones that must never be cut off want the lowest numbers.
- **Don't leave gaps at the start of the list.** Unused or off-line sprites before the first sprite on a line cost a clock each; after it they're usually free.
- **Move sprites you don't need off the line, not just off the screen.** A sprite at x 700 still costs its full time on its lines; set its z to 0, or move it below line 480.
- **Turn off layers you aren't using,** and use the lightest mode that does the job: a layer that's off costs the sprites nothing, even if it's still set up.
- **Keep heavy modes on layer 0.** Layer 1 waits for layer 0, so if one layer has to be 8bpp with 8-wide tiles, make it layer 0.

Turning a sprite off is one write, to the z bits in byte 6 of its attributes:

```bmasm
; sprite 5 off: its attributes are at $1FC00 + 5 * 8, byte 6 holds z in bits 2 and 3
    stz $9f25           ; ADDRSEL 0
    lda #<($fc00 + 5 * 8 + 6)
    sta $9f20
    lda #>($fc00 + 5 * 8 + 6)
    sta $9f21
    lda #$01            ; $1xxxx, no increment
    sta $9f22
    lda $9f23
    and #%11110011      ; z of 0: the sprite is off
    sta $9f23
```

## In BitMagic

BitMagic's emulator draws the screen the same way: a line ahead into line buffers, the layers and sprites sharing VRAM a clock at a time in the same order, the sprite finder and its timing, and the extra pixel after the swap. It matches VERA's Verilog on the tests that check this. With the layers on it can still be a clock out at the end of some lines, so a cut-off band of sprites can show a pixel or two more than on the hardware.

You can try the sprite screen at the top of this page on your own X16 or in the emulator: it's [`sprbudget`](https://github.com/Yazwh0/BitMagic.VeraTest/tree/main/hardware/sprbudget) in VeraTest, with five screens for sprites alone, with the layers on, and with the CPU writing VRAM.

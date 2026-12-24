---
layout: page
title: More Sprites on a Line
permalink: /veraimages/more-sprites
description: A VERA image that draws up to twice as many sprites on a line, by fetching each sprite's pixels while it draws the ones before. How it works, what fits, and the downloads.
image: /Images/MoreSpritesLayers.png
---
# More Sprites on a Line

> **I am not part of the VERA team.** This is my own unofficial build, not made, endorsed or supported by the VERA team or the Commander X16 project.

VERA can only draw so many sprites on a line before it runs out of time, and the rest are cut off. This VERA gets more drawn in the same time: 12 sprites 64 pixels wide on a line rather than 8 or 9, and 99 that are 8 wide rather than 53 to 61. Everything else is as it was, and programs don't need to change.

![The same sprites on 48.0.1 and on this VERA, with two 8bpp tile layers on](/Images/MoreSpritesLayers.png)

That's six rows of sprites, each wide enough to cross the screen, with two 8bpp tile layers on (their tiles are transparent, so only the sprites show). On the left, 48.0.1 runs out of time part way along every row. On the right, they all fit. Both are from a simulation of VERA's Verilog.

## What fits on a line

The most sprite pixels VERA draws on a line, before and after. The screen is 640 pixels wide, so at 640 or more there's enough to cover all of it:

| Sprites | No layers | Two layers | Two layers and the CPU |
| ------- | --------- | ---------- | ---------------------- |
| 8bpp, 64 wide | 514 → **794** | 416 → **787** | 380 → **656** |
| 8bpp, 16 wide | 472 → **794** | 388 → **753** | 359 → **656** |
| 8bpp, 8 wide | 424 → **794** | 344 → **753** | 311 → **656** |
| 4bpp, 64 wide | 615 → **794** | 544 → **793** | 512 → **793** |
| 4bpp, 16 wide | 554 → **794** | 504 → **793** | 512 → **781** |
| 4bpp, 8 wide | 489 → **794** | 448 → **793** | 459 → **765** |

The layers are 8bpp with 8 × 8 tiles, which use the most VRAM time. In the last column the CPU is writing to VRAM non-stop as well, with an `sta DATA0` every 4 cycles at 8MHz, which is about as fast as it can write.

As sums: a sprite now costs a clock a pixel, however wide it is and whatever its colour depth, out of the 798 clocks a line. Before, it cost 3 clocks to start and 2 more for every 4 pixels at 8bpp, or every 8 at 4bpp. A sprite that's off, or not on the line, still costs a clock if nothing is being drawn while VERA looks at it.

## How it works

VERA draws each line of sprites into a buffer, a line ahead of showing it. For every 4 pixels of an 8bpp sprite, or 8 of a 4bpp one, it needs a 32-bit word from VRAM. In 48.0.1, one piece of logic does both jobs in turn: fetch a word, draw it, fetch the next. Nothing is drawn while it waits.

This VERA splits it in two. A *fetcher* gets the next word while a *drawer* draws the one before, with room for one word between them:

![The first 21 clocks of a line, on 48.0.1 and on this VERA](/Images/MoreSpritesTiming.png)

It carries on from one sprite to the next, too. As soon as the drawer starts a sprite's last word, the fetcher starts on the next sprite, so there's usually no gap between them.

One case still costs a clock: when a sprite starts on the very pixel the last one is finishing on. VERA has to see what's in the buffer to decide which sprite is in front, so it waits for that pixel to be written first.

### Does it slow the layers down?

No. The CPU goes first for VRAM, then the layers, and sprites are always last, so more sprite fetches only use time nothing else wanted.

### What about the CPU?

Writing to VRAM while VERA draws takes time from the sprites, as it always has. Often you'll see less of it than before: if a fetch is held up for a clock or two there's usually still a word to be drawing, so nothing is lost.

It's different when VRAM is nearly fully used, with two 8bpp tile layers and 8bpp sprites. There the CPU writing non-stop takes about 130 pixels off the line, where it took about 35 before. There are still a lot more sprites than there were, and at 4bpp it hardly shows.

## Before you use it in a program

- **Every other VERA has the old limit.** That's every X16 as it comes, and the emulators. If your program needs the extra sprites, they'll be cut off for anyone without this VERA.
- **A program that relies on sprites being cut off will look different.** Sprites past the old limit now show up, and can collide.

[How VERA Draws the Screen](/emulator/vera-rendering) explains VERA's sprites and their limits, as they are in the released VERA.

## Download

| Version | Image selector | Download |
| ------- | :------------: | -------- |
| 48.0.120 | | [VERA_48.0.120.zip](/VeraImages/files/VERA_48.0.120.zip) |
| 48.0.121 | Yes | [VERA_48.0.121.zip](/VeraImages/files/VERA_48.0.121.zip) |

Both are 48.0.1 with [the fixes](/veraimages/#the-fixes), the [LUT savings](https://github.com/X16Community/vera-module/pull/42) and more sprites. 48.0.121 can switch between images as well. 48.0.120 can't, so if you use the selector, don't put it in image 0.

To try one, install it as image 1, 2 or 3 with `VERAFLASH.PRG` (see [Installing a VERA Image](/veraimages/installing)) and switch to it. `HELP` shows its version. Reset goes back to image 0, the VERA your X16 starts with.

## What it costs

More of VERA's FPGA, which was already nearly full. It has 5,280 LUTs, the small blocks of logic everything is made from:

| | LUTs used | Free | Registers |
| --- | --- | --- | --- |
| 48.0.1 with the fixes and the LUT savings | 4,991 | 289 | 1,592 |
| The same with more sprites (48.0.120) | 5,079 | 201 | 1,625 |
| With the image selector too (48.0.121) | 5,083 | 197 | 1,628 |

So it costs 88 LUTs and 33 registers, and VERA still meets its timing. It would fit without the LUT savings, but would take 72 more.

## How it's tested

- **Against the VERA before the change:** all 216 [VERA Testing](/veratest/) tests, comparing the picture, the sound and every value read. 210 are identical, and the other 6 are the ones that go past the old sprite limit on purpose.
- **Against a simple model:** 6,100 lines of random sprites, with VRAM kept busy at random, checked pixel by pixel along with the collisions.
- **On an X16:** 48.0.120 works. I haven't finished trying 48.0.121 yet; it's the same design with the image selector added.

To see it for yourself, run [`sprbudget`](https://github.com/Yazwh0/BitMagic.VeraTest/tree/main/hardware/sprbudget) from VeraTest, the test the picture at the top comes from. It has five screens, for sprites alone, with the layers on, and with the CPU writing VRAM. On this VERA every row should reach the right hand edge.

## The source

Each version is a branch of [Yazwh0/vera-module](https://github.com/Yazwh0/vera-module): [48.0.120](https://github.com/Yazwh0/vera-module/tree/sprites-120) and [48.0.121](https://github.com/Yazwh0/vera-module/tree/sprites-selector-121). The change is all in `fpga/source/graphics/sprite_renderer.v`. I've also offered it to the VERA project, as [pull request #43](https://github.com/X16Community/vera-module/pull/43).

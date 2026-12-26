---
layout: page
title: The VERA Fixes
permalink: /veraimages/fixes
description: Four bugs in the released VERA that I've fixed. What each one looks like on an X16, how to work around it, and which VERA images have the fix.
image: /Images/VeraFixLayers.png
---
# The VERA Fixes

> **I am not part of the VERA team.** These fixes are my own. I've offered them to the VERA project, but they aren't in any release yet, and aren't endorsed or supported by the VERA team or the Commander X16 project.

Getting the emulator to match VERA meant comparing the two very closely, which turned up some bugs in VERA itself. This page covers those and one that was already known: what goes wrong, who it affects and what to do about it.

| Fix | You'll see it if you use | In my images | Pull request |
| --- | ------------------------ | ------------ | ------------ |
| [Steep 4bpp lines](#steep-4bpp-lines) | VERA FX's line draw in 4-bit mode | 48.0.110 and up | [#39](https://github.com/X16Community/vera-module/pull/39) |
| [1bpp bitmap colours](#1bpp-bitmap-colours) | A palette offset on a 1bpp bitmap | 48.0.110 and up | [#40](https://github.com/X16Community/vera-module/pull/40) |
| [65C816 16-bit accesses](#65c816-16-bit-accesses) | 16-bit loads and stores to VERA | 48.0.110 and up | [#41](https://github.com/X16Community/vera-module/pull/41) |
| [Layers that move](#layers-that-move) | Two layers, or lots of VRAM access while drawing | Not yet | [#44](https://github.com/X16Community/vera-module/pull/44) |

The images are on the [VERA Images](/veraimages/) page. Every other VERA has these bugs, including the official 0.3.2 and 48.0.1, so a program for other people's X16s still needs to work around them.

There's one more change in 48.0.120 and 48.0.121 that isn't a bug fix: they draw up to twice as many sprites on a line before running out of time. VERA's limit works as it was designed to, so that has a page of its own, [More Sprites on a Line](/veraimages/more-sprites).

The pictures are all from a simulation of VERA's Verilog.

## Steep 4bpp lines

VERA FX can draw lines for you, by moving a second address along with the first. In 4-bit mode a steep line has to move across by half a byte at a time, which VERA gets wrong. Steep lines going right come out vertical, and steep lines going left move two pixels at a time:

![16 lines drawn with FX line draw in 4-bit mode: before, the steep ones are vertical or at the wrong angle](/Images/VeraFixLines.png)

Shallow lines are fine, and so is 8-bit mode.

**Without the fix:** draw steep lines in 8bpp, or plot them yourself.

## 1bpp bitmap colours

The palette offset, in bits 11 to 8 of a bitmap layer's H-Scroll, picks which 16 colours it uses. VERA ignored it for 1bpp bitmaps, so set pixels were always colour 1. Here are two layers with offsets 3 and 10:

![Two striped 1bpp bitmaps: before, both are white. With the fix, one is dark red and the other teal](/Images/VeraFixPalette.png)

1bpp tiles aren't affected, as their colours come from the tile map.

**Without the fix:** change colour 1 in the palette. Every 1bpp bitmap on the screen gets the same colour.

## 65C816 16-bit accesses

This one is only for X16s with a 65C816. A 16-bit load or store is two accesses, one straight after the other. VERA was still dealing with the first when the second replaced its address, so both used the second one's register:

{% include generated/verafixes-816.html %}

Loads went wrong in the same way. On an X16 with a 65C816 at 8MHz, nearly all of the 128,000 bytes I stored were wrong without the fix, and none were with it. This one was already [a known issue](https://github.com/X16Community/vera-module/issues/37).

**Without the fix:** use 8-bit loads and stores for VERA's registers. 65c02 programs aren't affected.

## Layers that move

VERA draws each layer a line ahead, against the clock. If a layer still has something left to do when the line ends, it ends up in the next line. Usually that moves the whole line to the right, by 4 pixels in 8bpp.

Here layer 1 is white stripes over layer 0's green ones, with the CPU writing to VRAM so that layer 1 sometimes runs out of time. The lines showing black have moved:

![White stripes over green: before, some lines have moved 4 pixels right and show black. With the fix, none have](/Images/VeraFixLayers.png)

With the fix, whatever is left over is dropped when the next line starts. The line that ran out of time still ends a few pixels short, but the next one is right.

This fix is newer than the others. It's been tested in simulation, but not on an X16 yet, and it isn't in any of my images.

**Without the fix:** see [how to avoid it](/emulator/vera-rendering#how-to-avoid-it), which also has the detail on what goes wrong and when.

## In BitMagic's emulator

The emulator does what the released VERA does, bugs included, so what you see is what a real X16 will show. [FX fixed mode](/debugger/projectfile#fx-fixed-mode) turns on the first two fixes, along with the other places the official emulator differs from VERA. Use it to see how a program would look, not as a way round the bugs.

## How they're tested

Each fix has its own tests in [VERA Testing](/veratest/), which run programs on VERA's Verilog and compare the screen with what it should be. The first three have been run on an X16 too, and [the tools](/veraimages/#the-tools) have a program for each, so you can check your own VERA:

| Fix | Program |
| --- | ------- |
| Steep 4bpp lines | `FXLINE.PRG` |
| 1bpp bitmap colours | `PALETTE.PRG` |
| 65C816 16-bit accesses | `VERA816.PRG` |

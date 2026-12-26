---
layout: page
title: VERA Images
permalink: /veraimages/
description: VERA images for the Commander X16, the official releases and builds with the image selector and the latest fixes, plus VERAFLASH.PRG to install them.
---
# VERA Images

> **I am not part of the VERA team.** Apart from the official releases, which are linked to where they're published, the images here are my own unofficial builds. They aren't made, endorsed or supported by the VERA team or the Commander X16 project, and the fixes in them are my own work, offered to vera-module but not part of any release. Please don't take problems with them to the VERA team. For VERA itself, go to [X16Community/vera-module](https://github.com/X16Community/vera-module).

VERA is the X16's video chip, an FPGA that loads its design (its *image*, or bitstream) from a flash chip when the X16 starts. You can replace that image from the X16 itself, to update VERA or to try a newer one.

Three kinds of image are here as well as the official releases:

- **With the image selector:** VERA can hold up to four images in its flash and switch between them without a reset. Keep one you trust as the one the X16 starts with, and switch to the others to try them. Reset always comes back.
- **With the fixes:** 48.0.1 with three fixes that aren't in a release yet (see [below](#the-fixes)).
- **With more sprites:** 48.0.1 with the fixes, drawing up to twice as many sprites on a line. See [More Sprites on a Line](/veraimages/more-sprites).

To install any of them, see [Installing a VERA Image](/veraimages/installing).

> **Not for CX16-UPDATE.** My images aren't compatible with the `CX16-UPDATE` tool. Install them with `VERAFLASH.PRG`.

For fun, there are two experiments too: [the copper VERA](/veraimages/copper), which adds an Amiga-style copper to VERA at the cost of the TV outputs, and [sprite effects](/veraimages/sprite-effects), where sprites can shade, light, tint or cut through the layers above them.

## The images

| Version | Based on | Image selector | Fixes | More sprites | Download |
| ------- | -------- | :------------: | :---: | :----------: | -------- |
| 0.3.2 | The official v0.3.2, as fitted to X16s | | | | [Official release](https://github.com/X16Community/vera-module/releases/tag/v0.3.2) (`VERA_FX_V0.3.2.BIN`) |
| 0.3.201 | 0.3.2 | Yes | | | [VERA_0.3.201.zip](/VeraImages/files/VERA_0.3.201.zip) |
| 48.0.1 | The official v48.0.1, the latest release | | | | [Official release](https://github.com/X16Community/vera-module/releases/tag/v48.0.1) (`VERA_48.0.1.BIN`) |
| 48.0.101 | 48.0.1 | Yes | | | [VERA_48.0.101.zip](/VeraImages/files/VERA_48.0.101.zip) |
| 48.0.110 | 48.0.1 | | Yes | | [VERA_48.0.110.zip](/VeraImages/files/VERA_48.0.110.zip) |
| 48.0.111 | 48.0.1 | Yes | Yes | | [VERA_48.0.111.zip](/VeraImages/files/VERA_48.0.111.zip) |
| 48.0.120 | 48.0.1 | | Yes | Yes | [VERA_48.0.120.zip](/VeraImages/files/VERA_48.0.120.zip) |
| 48.0.121 | 48.0.1 | Yes | Yes | Yes | [VERA_48.0.121.zip](/VeraImages/files/VERA_48.0.121.zip) |

The source for each of my builds is a branch of [Yazwh0/vera-module](https://github.com/Yazwh0/vera-module): [0.3.201](https://github.com/Yazwh0/vera-module/tree/v0.3.2-selector), [48.0.101](https://github.com/Yazwh0/vera-module/tree/boot-image-select-101), [48.0.110](https://github.com/Yazwh0/vera-module/tree/fixes-110), [48.0.111](https://github.com/Yazwh0/vera-module/tree/fixes-selector-111), [48.0.120](https://github.com/Yazwh0/vera-module/tree/sprites-120) and [48.0.121](https://github.com/Yazwh0/vera-module/tree/sprites-selector-121).

My builds keep the official version and add two digits to the build number: `01` for the image selector, `10` for the fixes and `11` for both, then `20` for the fixes and more sprites, and `21` for those with the selector. `HELP` in BASIC shows which VERA is running. The version is in each file too, at the start of the comment before the bitstream (`VERA R48.0.111`) as in the official releases, so `VERAFLASH.PRG` can show which VERA is in each image.

The first four of my builds, up to 48.0.111, have been run on an X16 with the test programs below, and behaved as expected: the fixes builds pass every test, and the others show the bugs the fixes are for. 48.0.120 works on an X16 too, and 48.0.121 is still being tried.

**Which one?** For the latest VERA with the fixes, and the option to switch, 48.0.111. For more sprites as well, 48.0.121, which is new and has had much less use. To keep the VERA your X16 came with but be able to try others, 0.3.201.

VERA is copyright Frank van den Hoef, under the [MIT licence](https://github.com/X16Community/vera-module/blob/main/LICENSE). My builds are modified versions of it, and each zip has the licence in it.

## The tools

[VERATOOLS.zip](/VeraImages/files/VERATOOLS.zip) has the programs to install and test the images. Copy them to the X16's SD card.

| Program | Description |
| ------- | ----------- |
| `VERAFLASH.PRG` | Backs up VERA's flash, writes images, installs the boot table for switching, and switches. See [Installing a VERA Image](/veraimages/installing). |
| `VERABUS.PRG` | Writes and reads back VRAM through both data ports and checks the address registers. 0 errors on any good VERA. |
| `VERA816.PRG` | 65C816 only: 16-bit reads and writes to VERA's registers. 0 errors needs the back to back fix. |
| `VERASOAK.PRG` | `VERABUS`'s tests over and over, until a key is pressed, with running totals. |
| `FXLINE.PRG` | Draws 16 lines with FX line draw in 4-bit mode. Needs the 4bpp line fix for them all to be straight. |
| `PALETTE.PRG` | Two 1bpp bitmap layers with palette offsets. Needs the palette offset fix for them to be dark red and teal rather than white. |

`FXLINE` and `PALETTE` wait for a key, then print VERA's version and what you should have seen.

The tools are my own, under the [GPL v3](https://github.com/Yazwh0/BitMagic.VeraTest/blob/main/LICENSE), and their source is in [VeraTest](https://github.com/Yazwh0/BitMagic.VeraTest/tree/main/hardware). So are the demos that come with the two experiments. The licence and links to the source are in the zips.

## The fixes

| Fix | Description | Pull request |
| --- | ----------- | ------------ |
| 4bpp FX line draw | Steep lines drawn with FX line draw in 4-bit mode came out vertical, or stepped two pixels at a time. | [#39](https://github.com/X16Community/vera-module/pull/39) |
| 1bpp palette offset | 1bpp bitmap layers ignored the palette offset, and were always colour 1. | [#40](https://github.com/X16Community/vera-module/pull/40) |
| 65C816 back to back accesses | 16-bit loads and stores from a 65C816 read or wrote the wrong register for the second byte. | [#41](https://github.com/X16Community/vera-module/pull/41) |

[The VERA Fixes](/veraimages/fixes) has pictures of each, what to do without them, and a fourth that isn't in an image yet. Each one is tested in simulation with [VERA Testing](/veratest/).

## The image selector

Writing CTRL (`$9F25`) with bit 7 set reloads VERA from the image in bits 1 and 0: `$80` to `$83` for images 0 to 3. Afterwards VERA is as it is at power on, so the screen needs setting up again: see [switching between images](/veraimages/installing#switching-between-images). [How the Image Selector Works](/veraimages/selector) has the details.

## A note on timing

How VERA picks up the CPU's bus isn't covered by its timing constraints, so it varies from build to build of the same design. One build of 48.0.101 corrupted writes from a 65C816 while working on a 65C02. Every build here has had its bus timing checked as placed, with at least 4 ns of margin holding the written data, and all but 48.0.121 have then been run on hardware.

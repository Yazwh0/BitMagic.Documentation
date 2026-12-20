---
layout: page
title: Installing a VERA Image
permalink: /veraimages/installing
description: Back up your X16's VERA, then update it, or set it up to switch between several VERA images, with VERAFLASH.PRG.
---
# Installing a VERA Image

> **I am not part of the VERA team.** `VERAFLASH.PRG` and the unofficial images on these pages are my own work, not made, endorsed or supported by the VERA team or the Commander X16 project. Please don't take problems with them to the VERA team.

`VERAFLASH.PRG` writes VERA images to VERA's flash chip from the X16 itself. You can use it two ways:

- **A plain update:** replace the VERA your X16 starts with.
- **Switching:** keep a VERA with the image selector as the one your X16 starts with, and put up to three more in the flash to switch to. Reset always comes back to the first. This is how to try a new VERA without replacing yours.

The images on these pages aren't compatible with the `CX16-UPDATE` tool, so use `VERAFLASH.PRG` for them.

Writing VERA's flash can leave VERA unable to start if it goes wrong at the wrong moment, and then only a flash programmer (such as an XGecu T48 with a SOIC-8 clip) can bring it back. The tool checks everything it writes and tells you when not to reset, but read this page through before you start.

## What you need

- `VERAFLASH.PRG` (in [VERATOOLS.zip](/VeraImages/files/VERATOOLS.zip)) and the VERA images you want, from the [VERA images](/veraimages/) page, on your X16's SD card.
- A jumper for VERA's **JP1**. With JP1 closed, VERA's SPI goes to its flash chip instead of the SD card. That's how the flash is written, and why the SD card can't be used while it's closed. The tool asks you to close and open it.

## How the flash is laid out

VERA's flash (2MB) holds a small **boot table** at the start, then four **images** of 128K each:

| Address | Contents |
| ------- | -------- |
| `$000000` | The boot table: where each image starts. Power on and reset load image 0. |
| `$020000` | Image 0, the VERA your X16 starts with |
| `$040000` | Image 1 |
| `$060000` | Image 2 |
| `$080000` | Image 3 |

As shipped, the flash has no boot table, just one VERA at `$000000`. Installing the boot table is a one-off step.

## Back up first

Run `VERAFLASH.PRG` and press `B`. Close JP1 when it asks, and open it again when it asks. It saves the start of the flash, the VERA your X16 shipped with, as `VERABAK.BIN`, then offers to save it as `VERA0.BIN` too. Say yes. Copy `VERABAK.BIN` somewhere safe: it's what a flash programmer would put back.

## A plain update

1. Put the VERA you want on the SD card as `VERA0.BIN`.
2. In `VERAFLASH.PRG`, press `0`. It checks the file (its size and the bitstream's own checksum) and shows its version, asks you to close JP1, then writes it to image 0 and reads it back. On a flash as shipped this is safe: your X16 doesn't start from image 0 yet.
3. Press `I` to install the boot table. It checks image 0 is a whole VERA first. Then **don't reset or turn off until it says DONE**: between erasing the start of the flash and writing the boot table, VERA wouldn't start.
4. Open JP1 and reset. Type `HELP` to see the VERA version.

Once the boot table is there, updating is just step 2: write the new VERA to image 0 with `0`. VERA starts from image 0, so the tool asks you not to reset until it's done.

## Switching between images

1. Do the backup, steps 2 and 3 of the plain update with the backup as `VERA0.BIN` (the `B` step can save it under that name), and reset. Your X16 now starts the VERA it always had, from image 0.
2. Write a VERA **with the image selector** to image 0 with `0`, for example 0.3.201, which is the VERA X16s shipped with, with the selector added. Only a VERA with the selector can switch, and image 0 is the one that's always running after a reset.
3. Put the VERAs you want to try on the card as `VERA1.BIN` to `VERA3.BIN`, and write them with `1` to `3`.
4. Switch with `R` in `VERAFLASH.PRG` and the image number. It reloads VERA, waits for it, sets the screen up again, and shows the new VERA's version. From BASIC instead, for image 2 (writing `$80` plus the image number to VERA's CTRL register):

   ```text
   POKE $9F25,$82:FOR I=1 TO 2000:NEXT:SYS $FF81
   ```

   The pause matters: `SYS $FF81` sets the screen up again, and if it runs before VERA has finished loading, the keyboard stops working until you reset.
5. Press reset to come back to image 0.

If an image is empty or doesn't work, the screen stays blank after switching: press reset.

## The other keys

| Key | Description |
| --- | ----------- |
| `S` | What's in the flash: the boot table, and what's in each image, with its version. |
| `Q` | Quit. |

Every erase and write goes through one check that refuses anything outside what that step may change: images only for `0` to `3`, and only the boot table for `I`. Everything written is read back and compared.

## If something goes wrong

- **The tool says not to reset:** don't. Leave JP1 closed and try the step again. As long as the X16 stays on, VERA keeps running and the flash can be written.
- **The screen is blank after switching images:** press reset.
- **VERA doesn't start at all after a reset:** the flash needs a programmer. Write `VERABAK.BIN` back to the start of the flash.

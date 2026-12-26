---
layout: page
title: Writing a Harness
permalink: /ca65/export/harness
redirect_from: /ca65export/harness
description: Write the small BitMagic project that builds a library for ca65, with its settings and the routines ca65 code calls.
---
# Writing a Harness

A harness is a BitMagic project that builds just the library: it imports it, chooses its settings, and adds the routines ca65 code will call. It's a normal project, with a `project.json` and a `.bmasm` file, so you can build and debug it in VSCode like any other.

This is the LZ4 one:

{% include generated/ca65export-harness.html %}

## Settings

A library's settings are chosen in C#, the same as in an app. That's where the harness decides what goes into the export: here the LZ4 decompressor reads from RAM, writes to RAM, and reads 512 compressed bytes a call. A different set of settings is a different harness, so one library can be exported several ways, say one that writes to VRAM.

Some settings want a name or an address when the library is built, such as LZ4's `FromRam`. A ca65 program will want to give its own when it runs, so give the setting any label, and have one of your routines replace it: `lz4_init` above puts the address from `r0` into the library's read position.

## The routines ca65 calls

The library's own routines can be exported as they are, but a few small routines of your own usually make it easier to use from ca65:

- Take values in registers or the kernal's `r0` to `r15` (`KERNAL:r0L` and so on), rather than relying on names the ca65 code can't see.
- Call the library's C# macros, which write code into the app, inside a routine. `lz4_to_ram` calls `Lz4.ChangeToRam(0)` to set the library up for RAM, then puts the address in `.YYXX` in place of the 0.
- Keep them in the same segment as the library's code, so they move with it.

Give each routine a comment saying what it takes and returns, as that's all the ca65 side will see.

## Segments

Each segment needs an address on the line that defines it, so `bmca65` can move it to find the addresses. The addresses only matter for the build; ld65 decides where the segments end up:

{% include generated/ca65export-segments.html %}

- Every segment with something in it must be exported, even if only `.padvar`s are in it. One that isn't stops the export, as its addresses would otherwise stay fixed where BitMagic put them.
- A segment that holds code or data needs a filename, as any BitMagic segment does. BitMagic writes the file, but the export doesn't need it.
- With cc65's own segment names (`CODE`, `RODATA`, `DATA`, `BSS`, `ZEROPAGE`) the library links with the stock configs. Any other name needs a line in the ld65 config, which the export's header gives you.
- A segment with `.align` must start on that alignment. It's moved in steps that keep it, and starts on it in the ca65 output, with `align` in the config line.
- `place <alias>.code` puts the library's code where you want it, usually in the same segment as your routines.

## What doesn't export

Anything that depends on where the code is, other than as an address plus a constant, stops the export with the line it's on:

| In the source | Why |
| --- | --- |
| `label * 2`, `label >> 4`, `label & $f0` | ld65 can only add a constant to an address. |
| `lda #label`, a whole address as an immediate | Only one byte fits. Use `#<label` or `#>label`. |
| A string in a `.byte` with a byte of an address | Put the address on a line of its own. |
| A segment with something in it that isn't exported | Its addresses would stay fixed. |
| `.align` in a segment that doesn't start on it | Its layout would change wherever it's linked. |

Code that only works because of where it happens to land, such as a branch timed not to cross a page, can't be found this way. Use `.align` to say what it needs.

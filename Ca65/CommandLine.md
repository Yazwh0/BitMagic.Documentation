---
layout: page
title: bmca65 Command Line
permalink: /ca65/export/commandline
redirect_from: /ca65export/commandline
description: bmca65's options, what it writes, and how --verify checks an export.
---
# bmca65 Command Line

```text
bmca65 <project.json | generated.bmasm> <output.s> [options]
```

Given a `project.json`, `bmca65` builds the project, its C# included, then exports it. The line info points at the original `.bmasm` files. Given a `.bmasm` the template engine has already made (with [`saveGeneratedBmasm`](/debugger/projectfile)), it exports that, and the line info points at it.

| Option | |
| --- | --- |
| `--segment Name=CA65NAME` | A BitMagic segment, and the ca65 segment to write it to, eg `--segment Bss=BSS`. Every segment with something in it must be listed. |
| `--export name=ca65name` | A BitMagic name, eg `Main:lz4_init`, for ca65 code to import as `ca65name`. The name is found the same way as anywhere in BitMagic, so the last part is usually enough if it's unique. |
| `--file src/main.bmasm` | With a project that builds more than one BitMagic file, which one to export. |
| `--verify` | Assemble and link the output where BitMagic built it, and check it's the same, byte for byte. |
| `--cc65 folder` | Where `ca65` and `ld65` are, for `--verify`, if they aren't on the `PATH`. |

Any problem stops the export with an error saying which line of the source it's on, and `bmca65` returns a non-zero exit code, so it can go in a build script.

## What it writes

One `.s` file, with:

- `.setcpu "65C02"`.
- If any segment needs it, the lines to add to the ld65 config's `SEGMENTS`, as comments. They name the memory areas in cc65's `cx16.cfg`, so change them to suit your config.
- `.dbg file` for each source file the line info refers to, with paths relative to the `.s`.
- `.export` for each export.
- Each segment, starting with a label (`__bm_Code` for the BitMagic segment `Code`), then the code and data, each line with its `.dbg line` and the BitMagic source as a comment.
- Each export, as a place in its segment: `lz4_init := __bm_Code`.

Assemble it with ca65 as normal. `-g` puts the line info in the object file, for debugging:

```text
ca65 -g -o lz4.o lz4.s
```

## --verify

`--verify` runs `ca65` on the output, then `ld65` with a config that puts each segment where BitMagic built it, and compares what ld65 writes with BitMagic's build:

```text
Wrote ca65/lz4.s.
Verified CODE: 512 bytes, the same as BitMagic's.
```

If they differ, it says where. It's worth using whenever you export, as it checks the whole chain: if ca65 and ld65 make the same bytes at the same addresses, they'll make the right ones at any other.

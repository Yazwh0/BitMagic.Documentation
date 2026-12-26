---
layout: page
title: Using an Exported Library
permalink: /ca65/using-an-export
description: "A worked example: export BitMagic's LZ4 decompressor to ca65, link it into a ca65 program with cc65's stock config, run it, and debug it in BitMagic down into the library's own source."
---
# Using an Exported Library

This walks through using BitMagic's LZ4 decompressor in a ca65 program, from the export to debugging the result. Everything here is in [BitMagic.X16.Libraries](https://github.com/Yazwh0/BitMagic.X16.Libraries) `LibraryDev/lz4-ca65`:

| File | |
| --- | --- |
| `src/main.bmasm` | The [harness](/ca65/export/harness): the library's settings and the routines ca65 calls. |
| `ca65/lz4.s` | The export, made by `bmca65`. |
| `ca65/test/test.s` | The ca65 program: decompresses some text and checks it against the original. |
| `ca65/project.json` | For debugging the ca65 program in BitMagic. |

You'll need the cc65 tools on your `PATH`, and [bmca65](/ca65/export#getting-bmca65).

## 1. Export the library

From the `lz4-ca65` folder:

```text
bmca65 project.json ca65/lz4.s --segment ZP=ZEROPAGE --segment Bss=BSS --segment Code=CODE --export Main:lz4_init=lz4_init --export Main:lz4_to_ram=lz4_to_ram --export Main:lz4_decompress=lz4_decompress --verify
```

That builds the harness and writes `ca65/lz4.s`, with the library's code in `CODE`, its variables in `BSS` and `ZEROPAGE`, and the three routines exported. `--verify` checks it against BitMagic's own build.

## 2. Call it from ca65

Import the routines and call them. `lz4_init` takes the compressed data in the kernal's `r0` and its length in `.YYXX`, `lz4_to_ram` takes where to write the output, and `lz4_decompress` reads 512 compressed bytes a call, returning carry set once it's all done:

{% include generated/ca65export-use.html %}

## 3. Build

Assemble the export, then build the program with it, from the `ca65` folder:

```text
cd ca65
ca65 -g -o lz4.o lz4.s
cl65 -t cx16 -C cx16-asm.cfg -u __EXEHDR__ -g -Wl --dbgfile,LZ4TEST.dbg -o LZ4TEST.PRG test/test.s lz4.o
```

- The library only uses cc65's own segment names, so cc65's stock `cx16-asm.cfg` is all it needs. ld65 puts it wherever it fits: here the library's code ends up at `$087E`, its variables at `$0E88` and its zero page at `$28`, nowhere near where BitMagic built it.
- Build from the folder `lz4.s` is in. Its line info refers to the library's `.bmasm` files relative to there, and the paths in the debug file are all taken from the folder `ld65` ran in, so they have to agree.
- `-g` and `--dbgfile` are only for debugging.

## 4. Run it

`LZ4TEST.PRG` decompresses the text to `$6000`, compares it with the original, and prints `LZ4 PASS`.

## 5. Debug it

`ca65/project.json` tells BitMagic about the program and its debug file. See [Debugging a ca65 Project](/ca65/debugging) for the details:

```json
{
    "autobootRun": true,
    "autobootFile": "LZ4TEST.PRG",
    "files": [
        {
            "type": "cc65",
            "debugFile": "LZ4TEST.dbg",
            "objectFiles": [ "lz4.o" ],
            "outputs": [
                { "filename": "LZ4TEST.PRG", "hasHeader": true }
            ],
            "basePath": "."
        }
    ]
}
```

Open the `ca65` folder in VSCode, put a breakpoint on the `jsr lz4_init` in `test/test.s`, and press `F5`. Stepping in from there goes into the library's own source, not the export:

| Step | Stops at |
| --- | --- |
| The breakpoint | `test/test.s`, `jsr lz4_init` |
| Step into | `src/main.bmasm`, the harness's `lz4_init` |
| Step into | `Libraries/Lz4/lz4.bmasm`, inside the library's `decompress_init` |

The call stack shows all three, and lines that were C# in the library are stepped over, as they are when debugging a BitMagic program.

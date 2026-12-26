---
layout: page
title: BitMagic Libraries in ca65
permalink: /ca65export/
description: Use BitMagic libraries, such as the LZ4 decompressor, in ca65 and cc65 projects, by exporting them to ca65 source with bmca65.
---
# BitMagic Libraries in ca65

BitMagic's [libraries](/x16libraries), such as the LZ4 decompressor, are written in BitMagic, with C# choosing what each one includes. With *BitMagic.Ca65Export* you can use them in a project built with ca65 and ld65 from the [cc65](https://cc65.github.io/) suite, too.

`bmca65`, its command line tool, builds the library and writes it out as ca65 source. You assemble that with ca65 and link it like any other object file, wherever ld65 wants to put it.

It's in its own repository, [BitMagic.Ca65Export](https://github.com/Yazwh0/BitMagic.Ca65Export).

## How it works

A library is built from a small BitMagic project, a [harness](/ca65export/harness), that imports it, picks its settings in C# the way an app would, and adds the routines your ca65 code calls. `bmca65` builds the harness, with all its C#, so what's left is plain assembly.

ca65 needs to know which bytes are addresses, so ld65 can fill them in wherever it puts the code. `bmca65` finds them by building the harness once as it is, then again with each segment moved. A byte that moves with a segment is an address in it, so it's written as that segment's start plus an offset. Everything else, such as `$9F20` or a kernal call, stays as the number BitMagic worked out:

{% include generated/ca65export-output.html %}

Instructions keep their opcode and addressing mode, with `a:` and `z:` so ca65 picks the same size as BitMagic did, and branches go to labels. `.dbg line` points at the original `.bmasm`, so a cc65 project debugged in BitMagic steps through the library's own source.

Anything it can't write as an address plus a constant, such as `label * 2`, stops the export with the line it's on, rather than writing something that only works where it was built. `--verify` goes one further: it links the output where BitMagic built it and checks it's the same, byte for byte.

## Example: LZ4

The LZ4 decompressor is exported in [BitMagic.X16.Libraries](https://github.com/Yazwh0/BitMagic.X16.Libraries) `LibraryDev/lz4-ca65`, with a ca65 program that decompresses some text with it and prints `LZ4 PASS` when the output matches the original.

The harness gives ca65 three routines: `lz4_init` takes the compressed data in `r0` and its length in `.YYXX`, `lz4_to_ram` takes where to write the output, and `lz4_decompress` reads 512 compressed bytes a call. A ca65 program uses them like this:

{% include generated/ca65export-use.html %}

To build it:

```text
bmca65 project.json ca65/lz4.s --segment ZP=ZEROPAGE --segment Bss=BSS --segment Code=CODE --export Main:lz4_init=lz4_init --export Main:lz4_to_ram=lz4_to_ram --export Main:lz4_decompress=lz4_decompress --verify
ca65 -g -o ca65/lz4.o ca65/lz4.s
cl65 -t cx16 -C cx16-asm.cfg -u __EXEHDR__ -g -Wl --dbgfile,LZ4TEST.dbg -o LZ4TEST.PRG test.s ca65/lz4.o
```

The library uses cc65's own segment names, so it links with the stock `cx16-asm.cfg`, at different addresses from where BitMagic built it.

## Getting bmca65

There isn't a download yet, so build it from the repository, which needs the [.NET 10 SDK](https://dotnet.microsoft.com/download):

```text
git clone https://github.com/Yazwh0/BitMagic.Ca65Export.git
cd BitMagic.Ca65Export
dotnet build src/BitMagic.Ca65Export.Tool -c Release -p:Platform=x64
```

`bmca65` is then in `src/BitMagic.Ca65Export.Tool/bin/x64/Release/net10.0`. With a BitMagic checkout next to it (`../BitMagic`) it builds against that; otherwise it uses BitMagic's NuGet packages.

Next: [writing a harness](/ca65export/harness), and the [command line](/ca65export/commandline).

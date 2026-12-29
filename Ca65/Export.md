---
layout: page
title: Exporting BitMagic Libraries
permalink: /ca65/export
redirect_from: /ca65export/
description: Use BitMagic libraries, such as the LZ4 decompressor, in ca65 and cc65 projects, by exporting them to ca65 source with bmca65.
---
# Exporting BitMagic Libraries

BitMagic's [libraries](/x16libraries), such as the LZ4 decompressor, are written in BitMagic, with C# choosing what each one includes. With *BitMagic.Ca65Export* you can use them in a project built with ca65 and ld65 from the [cc65](https://cc65.github.io/) suite, too.

`bmca65`, its command line tool, builds the library and writes it out as ca65 source. You assemble that with ca65 and link it like any other object file, wherever ld65 wants to put it.

It's in its own repository, [BitMagic.Ca65Export](https://github.com/Yazwh0/BitMagic.Ca65Export).

## How it works

A library is built from a small BitMagic project, a [harness](/ca65/export/harness), that imports it, picks its settings in C# the way an app would, and adds the routines your ca65 code calls. `bmca65` builds the harness, with all its C#, so what's left is plain assembly.

ca65 needs to know which bytes are addresses, so ld65 can fill them in wherever it puts the code. `bmca65` finds them by building the harness once as it is, then again with each segment moved. A byte that moves with a segment is an address in it, so it's written as that segment's start plus an offset. Everything else, such as `$9F20` or a kernal call, stays as the number BitMagic worked out:

{% include generated/ca65export-output.html %}

Instructions keep their opcode and addressing mode, with `a:` and `z:` so ca65 picks the same size as BitMagic did, and branches go to labels. `.dbg line` points at the original `.bmasm`, so a cc65 project debugged in BitMagic steps through the library's own source.

Anything it can't write as an address plus a constant, such as `label * 2`, stops the export with the line it's on, rather than writing something that only works where it was built. `--verify` goes one further: it links the output where BitMagic built it and checks it's the same, byte for byte.

## Example: LZ4

The LZ4 decompressor is exported in [BitMagic.X16.Libraries](https://github.com/Yazwh0/BitMagic.X16.Libraries) `LibraryDev/lz4-ca65`, with a ca65 program that decompresses some text with it and prints `LZ4 PASS` when the output matches the original. [Using an Exported Library](/ca65/using-an-export) works through it: exporting, calling it from ca65, building with cc65's stock config, and debugging it down into the library's source.

## Getting bmca65

`bmca65` runs on x64 Windows and Linux. With the [.NET 10 SDK](https://dotnet.microsoft.com/download) installed, get it as a .NET tool:

```bash
dotnet tool install -g BitMagic.Ca65Export
```

This puts `bmca65` on your PATH, so you can run it from any folder. It brings the BitMagic compiler with it, so there's nothing else to install, although `--verify` needs ca65 and ld65.

A .NET tool doesn't auto-update. To pick up a newer version later, run `dotnet tool update -g BitMagic.Ca65Export`.

### Keep a project on one version

If `bmca65` is part of your build, you can install it for just that project, so everyone who builds it has the same version. From the project's folder:

```bash
dotnet new tool-manifest
dotnet tool install BitMagic.Ca65Export
```

Commit the `dotnet-tools.json` that makes. After that `dotnet tool restore` installs the version it lists, and `dotnet bmca65` runs it.

### Build it yourself

You can also build it from the repository:

```text
git clone https://github.com/Yazwh0/BitMagic.Ca65Export.git
cd BitMagic.Ca65Export
dotnet build src/BitMagic.Ca65Export.Tool -c Release -p:Platform=x64
```

`bmca65` is then in `src/BitMagic.Ca65Export.Tool/bin/x64/Release/net10.0`. It uses BitMagic's NuGet packages. If you have a BitMagic checkout next to it (`../BitMagic`), it builds against that instead, which needs the checkout's emulator core and `zimodem_host.dll` built first (see BitMagic's build steps).

Next: [writing a harness](/ca65/export/harness), the [command line](/ca65/export/commandline), and [using an exported library](/ca65/using-an-export).

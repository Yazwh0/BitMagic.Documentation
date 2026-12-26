---
layout: page
title: Using cc65 Libraries in BitMagic
permalink: /ca65/libraries
description: Import a library built with cc65 (a .lib from ca65 and ar65) into a BitMagic program, and debug its source.
---
# Using cc65 Libraries in BitMagic

A library built with the cc65 tools, a `.lib` made by `ca65` and `ar65`, can be used in a BitMagic program. BitMagic reads the library, writes its code into your program wherever you say, and gives you its routines as names in a scope of your choice.

The [cc65 Library example](/examples/cc65-library) uses Mooinglemur's [ZSMKit](https://github.com/mooinglemur/zsmkit), a music player, this way.

## Importing a library

BitMagic ships with `cc65library.bmasm` for this. Parse the library, then write each of its segments where it should go, and its exports:

{% include generated/ca65-import-library.html %}

`CC65.Code` takes the library's own segment names, so check the library's documentation for them. Each can go anywhere in your program, including in a BitMagic segment of its own, such as one in banked RAM.

## The methods

### Parse

`Cc65Obj Parse(string filename, string scopeName, string sourcePath = "")`

Loads a library file and returns the object that represents it.

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `filename` | string | No | The `.lib` file to load. |
| `scopeName` | string | No | The scope to put the library's exports in, to keep them apart from your code. |
| `sourcePath` | string | Yes | The base path for the library's source. If the library was built with debug information (`-g`), BitMagic can step into the original code. |

### Code

`void Code(string segmentName, Cc65Obj lib)`

Writes the code for one of the library's segments, here.

`segmentName` is the library's segment name, not a segment in the BitMagic project.

### Exports

`void Exports(Cc65Obj lib)`

Writes the library's exports, such as the addresses of its routines and variables, into the scope given to `Parse`. Your code then calls them by that scope: `jsr zsm:zsm_init_engine`.

## Debugging the library

If the library was built with `-g` and `sourcePath` points at its source, you can step into it and set breakpoints in its `.s` files, the same as in a `.bmasm` file. Change the language of the library's `.s` files to `BitMagic X16 Asm` so VSCode lets you put breakpoints there: press `Ctrl+K M` and pick it from the list, or use the language selector at the bottom right of the editor.

![Breakpoints in ZSMKit](/Images/examples/cc65-library/cc65breakpoint.gif)

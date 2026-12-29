---
layout: home
permalink: /
title: What is BitMagic?
description: "BitMagic is a Commander X16 development suite for VSCode: compiler, debugger and emulator."
image: /Images/DebuggerExample.png
---
# What is BitMagic?

Follow BitMagic on [Bluesky](https://bsky.app/profile/bitmagic.bsky.social) for news and updates.

BitMagic is a development suite for the Commander X16, delivered as a VSCode extension. It brings together three things:

- a **compiler** for 65c02 and 65816 assembly, with a C# macro system for generating code;
- a source-level **debugger**, so you step, breakpoint and inspect the X16 like any modern language;
- an **emulator** for the X16, which the debugger runs and which also ships standalone.

BitMagic's emulator is close to the official X16 emulator but not a perfect match. You can follow the open issues on [GitHub](https://github.com/Yazwh0/BitMagic/issues).

BitMagic rounds off the sharp corners of 65c02 development, making retro dev fun!

Install it from the [VSCode marketplace](vscode:extension/yazwh0.bitmagic) or [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic) for VSCodium, or search for `BitMagic` in your editor, then head to [Getting Started](/getting-started).

## Start here

- [Getting Started](/getting-started): install, scaffold a project, run it, set a breakpoint.
- [The CPU](/cpu/): how the 65c02 and the 65816 work, and what to know about a 65816 in an X16.
- [The Compiler](/compiler/): assembling `.bmasm` source, segments and scopes.
- [The Template Engine](/templateengine/): generating code with C#.
- [The Debugger](/debugger/): debugging the X16 inside VSCode.
- [cc65 and ca65](/ca65/): debugging ca65 programs, using cc65 libraries, and using BitMagic's libraries in ca65.
- [BASIC](/basic/): debugging X16 BASIC programs, with the X16 BASIC extension.
- [C with Oscar64](/oscar64/): debugging C compiled with Oscar64, with the X16 Oscar64 extension.
- [Prog8](/prog8/): debugging Prog8 programs, with the X16 Prog8 extension.
- [Remote Debugging](/remote/): debugging on a real X16 over its WiFi card, including code for hardware the emulator doesn't have, with the X16 Remote extension.
- [VERA Testing](/veratest/): playing with changes to VERA's Verilog, testing the existing versions, and checking emulators against the real thing. An independent project: I'm not part of the VERA team.
- [X16 Reference](/reference/): the Commander X16 Programmer's Reference Guide inside VSCode, to read, search and look things up from your code, with the X16 Documentation extension.
- [The Emulator](/emulator): running the X16 standalone.
- [MCP Agent](/mcpagent): letting an AI agent drive a debug session, or just compile `.bmasm`, for you.

## Support

This is a one-person project, so support is limited.

Bug reports and other BitMagic issues go on the [GitHub issue tracker](https://github.com/Yazwh0/BitMagic/issues), where they won't get lost.

For questions about the X16 itself, start with the [X16Community docs](https://github.com/X16Community/x16-docs/tree/master), then the [X16 forums](https://cx16forum.com/forum/) or the associated [Discord](https://discord.gg/nS2PqEC).

![Debugger Example](/Images/DebuggerExample.png)

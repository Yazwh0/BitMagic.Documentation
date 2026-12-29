---
layout: home
title: The CPU
permalink: /cpu/
description: "How the X16's 65c02 works, how the 65816 differs, and what to know about using a 65816 on an X16."
image: /Images/Cpu-Registers.png
---
# The CPU

The X16 comes with a 65c02 running at 8MHz, and a 65816 can be fitted in its place. BitMagic builds for, emulates and debugs both. These pages explain how each one works:

- [The 65c02](/cpu/65c02): registers, flags, memory, addressing and timing. Start here if you're new to the 6502 family.
- [The 65816](/cpu/65816): what it adds, such as 16 bit registers and a zero page that moves, with examples of each.
- [The 65816 on the X16](/cpu/65816-on-the-x16): what's different there, as the X16, its kernal and VERA were all made for a 65c02.

For how to write 65816 code in BitMagic, with its directives and settings, see [65816](/compiler/65816) in the compiler's pages.

## Compare the two

| | 65c02 | 65816 |
| --- | --- | --- |
| `A`, `X` and `Y` | 8 bit | 8 or 16 bit, as you choose |
| Stack | 256 bytes, at `$0100` | Anywhere in the first 64K, any size |
| Zero page | `$0000` to `$00ff` | Called the direct page: 256 bytes, starting anywhere in the first 64K |
| Memory it can reach | 64K | 16MB, but [the X16 only uses 64K](/cpu/65816-on-the-x16#there-is-still-only-64k) |
| Copying memory | A loop | `mvn` and `mvp` copy a block in one instruction |
| Runs 65c02 code | Yes | Yes, other than `bbr`, `bbs`, `rmb` and `smb` |
| Speed on the X16 | 8MHz | 8MHz |

They run at the same speed. A 65816 is quicker when your program uses 16 bit registers, as it needs fewer instructions to do the same thing. [How much it saves](/cpu/65816-on-the-x16#see-what-it-saves) has some examples.

![The registers of the 65c02 and the 65816](/Images/Cpu-Registers.png)

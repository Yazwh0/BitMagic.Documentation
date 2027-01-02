---
layout: home
title: Remote Debugging
permalink: /remote/
description: Debug programs on a real Commander X16 from VSCode over its WiFi card, including code for hardware the emulator doesn't have.
---
# Remote Debugging

**[Install BitMagic X16 Remote](vscode:extension/yazwh0.bitmagic-x16remote)** opens the extension straight in VSCode. It's also on the [VSCode Marketplace](https://marketplace.visualstudio.com/items?itemName=yazwh0.bitmagic-x16remote), and on [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16remote) for VSCodium.

You can debug a program running on a real X16 from VSCode, the same way you'd debug it in the emulator. Set breakpoints on source lines, step, watch your variables and look at memory, while the code runs on the machine itself. The X16 talks to VSCode over its WiFi card.

It's a separate extension, *BitMagic X16 Remote*. It builds your BitMagic project as normal, sends it to the X16 and runs it there.

## Why debug on the machine?

The emulator is the quickest way to work, so use it while you can. Some things can only be tested on the real thing, though:

- **Hardware the emulator doesn't have.** An expansion card you're building, a prototype board, a new peripheral or a revision of an existing one. The emulator can't run code for hardware it knows nothing about, but the X16 can, and now you can step through that code as it talks to the hardware. See [Debugging New Hardware](/remote/newhardware).
- **Behaviour the emulator gets wrong**, or doesn't model: timing, a real SD card, a particular VERA or SMC firmware.
- **Bugs that only happen on the machine.** If it works in the emulator and not on the X16, you can now find out why.

## What you can do

- **Breakpoints** on source lines, and on addresses in the disassembly view.
- **Step** into, over and out, **continue** and **pause**. The X16's NMI button stops the program too.
- **Variables** in the same layout as the [debugger](/debugger/): CPU (registers and flags, with the [65816's](/remote/howitworks#on-a-65816) if you have one), Kernal (R0 to R15), Locals and Globals, with your `.var` and `.padvar` data typed and read from the X16. Change numbers while it's stopped.
- **Your hardware's registers**, in an *I/O* view, for the parts of the I/O area you allow. See [Debugging New Hardware](/remote/newhardware).
- **The call stack**, from the `jsr` return addresses on the X16's stack.
- **Memory and disassembly views**, read from the X16, and hovers that show a label's address and value.
- **The screen is left alone.** While it's stopped, the debugger doesn't touch VERA, so whatever your program drew is still there.
- **The SD card**, in an *X16 SD Card* view in VSCode's Explorer, or over FTP from the command line tool. See [Files and Unloading](/remote/files).
- **Which X16 you're on**: its name on your network (or its address) in the status bar, the call stack and the SD card view. The X16 shows which PC it connected to.

## Getting started

1. Install *BitMagic X16 Remote* from the [VSCode Marketplace](vscode:extension/yazwh0.bitmagic-x16remote), or from [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic-x16remote) for VSCodium. It installs the [BitMagic extension](/getting-started) too.
2. Put the debugger on the X16's SD card with *X16 Remote: Write the Debugger to an SD Card*. See [Setting Up](/remote/setup) for that and the WiFi card.
3. Open your BitMagic project in VSCode. While a workspace with `.bmasm` files is open, VSCode waits for the X16 in the background, and the status bar says so.
4. On the X16, `LOAD "DEBUG.PRG"` and `RUN`. It dials VSCode, and the status bar changes to show the X16 has connected.
5. Press `F5`. The session uses the connection straight away.

If there's no `launch.json`, `F5` debugs the folder's `project.json`, or the open `.bmasm` file. To make one, add this:

```json
{
    "type": "x16remote",
    "request": "launch",
    "name": "Debug on the X16",
    "program": "${workspaceFolder}/project.json",
    "stopOnEntry": true
}
```

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `program` | string | false | The `project.json` or `.bmasm` file to build and debug. |
| `stopOnEntry` | bool | true | Stop on the program's first instruction. |
| `port` | number | true | The port the X16 dials. Defaults to the `x16remote.port` setting, `6464`. |
| `ioAccess` | string array | true | Parts of the I/O area the debugger may read and write, eg `[ "$9f60-$9f6f" ]`. None by default. See [Debugging New Hardware](/remote/newhardware). |

When you stop debugging, the program on the X16 is ended, as if it had returned, and the X16 waits for the next session with its SD card free to use. Press `F5` again to run your program afresh, with no need to touch the X16. To take the debugger off the X16, see [Files and Unloading](/remote/files).

## Trying it without an X16

The BitMagic emulator has the [WiFi card](/emulator/wificard) too, so you can try the whole thing on one machine. Run the stub project from the extension's repository, `x16/stub/project.json`, in the emulator: its `DEBUGHOST.TXT` makes it dial `127.0.0.1:6465`, the port the extension's tests use, so a real X16 on your network can't get in their way. Set `x16remote.port` to `6465` (or change the file to `6464`), then press `F5` on your project in a second VSCode window.

## What it can't do

- **Your program can't use the WiFi card** while it's being debugged, as that's how it talks to VSCode.
- **Time doesn't stop.** While the program is stopped, timers, audio and your hardware carry on, and interrupts that come in are lost rather than replayed.
- **It needs the BRK vector.** Breakpoints and stepping go through it, so a program that replaces it takes the debugger with it. The IRQ and NMI vectors are only for pausing: replace the IRQ one without chaining on and Pause stops working, replace the NMI one and the NMI button does. [How It Works](/remote/howitworks) lists everything it uses.
- **It needs 23 bytes of fixed RAM** for its interrupt handler: `$0342` to `$0358` on ROM R47 and later, `$07E9` to `$07FF` on R46 and earlier. Your program mustn't use them, or move the handler with `x16remote.handlerAddress`. See [How It Works](/remote/howitworks).
- **Breakpoints can't go in ROM**, and stepping treats a `jsr` into ROM as a single step.
- **Native mode on a 65816 needs ROM R47 or later.** Older ROMs crash on a breakpoint there. See [On a 65816](/remote/howitworks#on-a-65816).
- **I/O is only read where you say.** The memory view, variables and watches skip `$9f00` to `$9fff`, as reading a register can change it, unless you list a range in `ioAccess`. The WiFi card is always off limits. See [Debugging New Hardware](/remote/newhardware).

It's been tested with ROM R46, as shipped on many X16s, and R49. If something doesn't work on your X16, let me know.

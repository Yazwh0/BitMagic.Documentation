---
layout: home
title: Debugger
permalink: /debugger/
description: Debug the X16 inside VSCode. Launch a project, step, and inspect machine state.
image: /Images/DebuggerRunning.png
---
# The Debugger

[![Build](https://github.com/Yazwh0/BitMagic/actions/workflows/build-test.yml/badge.svg)](https://github.com/Yazwh0/BitMagic/actions/workflows/build-test.yml)

You can debug your applications from within VSCode, like you would any modern language. Because we use VSCode to provide the IDE, it means we can leverage the interface to provide the best developer experience possible.

## Host system compatibility

The machine must have a x64 CPU, as the underlying emulator is written in x64 assembler.

Windows and Linux are both supported. Linux is tested on Ubuntu.

### Linux prerequisites

The Linux build needs a reasonably recent distro, plus a few libraries that aren't always installed:

- **glibc 2.34 or later** and **libstdc++ from GCC 11 or later**. In practice that's Ubuntu 22.04, Debian 12, Fedora 35, RHEL 9 or later. Older distros, such as Ubuntu 20.04 or Debian 11, won't load the emulator's native libraries.
- **The .NET 10 runtime.** The extension downloads its own copy by default (the `useBundledDotnet` setting); otherwise [install it](https://learn.microsoft.com/dotnet/core/install/linux) yourself.
- **OpenAL** for audio (`libopenal1`).
- **OpenGL**, with a working driver (`libgl1` and Mesa's `libgl1-mesa-dri`, or your GPU vendor's driver).
- **An X11 or Wayland display.** The window is drawn with GLFW, which needs the usual X11 libraries (`libx11-6`, `libxcursor1`, `libxrandr2`, `libxi6`, `libxinerama1`) or Wayland ones (`libwayland-client0`, `libwayland-cursor0`, `libwayland-egl1`, `libxkbcommon0`). A desktop install will already have these.

SDL2 and GLFW themselves are bundled, so you don't need to install them. On Debian or Ubuntu, this covers everything except .NET:

```bash
sudo apt install libopenal1 libgl1 libgl1-mesa-dri libx11-6 libxcursor1 libxrandr2 libxi6 libxinerama1
```

Under WSL you'll need WSLg for the emulator window, which Windows 11 has by default. A fresh WSL Ubuntu often lacks OpenAL and Mesa, so run the line above there too.

Apple devices are not supported, but if it's x64 based it *might* work. Try overriding the system check via VSCode's settings menu and let me know!

## Installation

[Install BitMagic](vscode:extension/yazwh0.bitmagic) opens the extension straight in VSCode; or search for `BitMagic` in the Extensions view. It is published to both the [VSCode marketplace](https://marketplace.visualstudio.com/items?itemName=yazwh0.bitmagic) and [Open VSX](https://open-vsx.org/extension/yazwh0/bitmagic), so VSCodium and other Open VSX based editors can install it too.

By default it downloads its own copy of the .NET runtime and the official emulator. Both can be overridden in the settings.

## Getting started

Run **Create BitMagic Project** from the command palette to scaffold a project, then press `F5`. The full walkthrough is in [Getting Started](/getting-started); once a session is running, [Debugging](/debugger/debugging) covers stepping, breakpoints, disassembly, the memory hex editor and jump-to-cursor.

### The launch config

`F5` runs whatever is selected in VSCode's **Run and Debug** panel, and that comes from a launch configuration in `.vscode/launch.json` in the workspace. **Create BitMagic Project** writes one for you, so normally there is nothing to do here. Set one up by hand when you are adding BitMagic to an existing folder, or want a second configuration.

To add one, either use **Run > Add Configuration** and choose the BitMagic entry, or paste this object into the `configurations` array in `.vscode/launch.json`:

```json
{
    "type": "bmasm",
    "request": "launch",
    "name": "Debug Application",
    "program": "${workspaceFolder}/project.json",
    "stopOnEntry": false,
    "debugArgs": [],
    "cwd": "${workspaceRoot}"
}
```

- **`type`** is always `bmasm`. It is what hands the session to the BitMagic debugger.
- **`program`** is the [project file](/debugger/projectfile), normally `project.json` at the workspace root. It can instead point straight at a `.bmasm` file, which then becomes the only source. An empty `project.json` (`{}`) is valid and boots to the BASIC prompt.
- **`cpu`** is optional, and runs the project on `WDC65c02` or `WDC65c816` whichever its [project file](/debugger/projectfile#machine-and-cpu) says. The code is built for it too, other than files with a `cpu` of their own.
- **`debugArgs`** passes extra arguments through to X16D.
- **`stopOnEntry`** pauses the session at its very first instruction instead of running straight through. Off by default.
- **`cwd`** is the working directory for the session.

![Debugger Running](/Images/DebuggerRunning.png)

## The debugger views

BitMagic adds its own views, each opened from the command palette under the **BitMagic** category. A view can be opened at any time, but stays empty until a debug session is running.

- **BitMagic: Open The Frame Control View** ([Frame Control](/debugger/framecontrol)): step a frame at a time, run to a point on the screen, and take [snapshots](/debugger/snapshots).
- **BitMagic: Open The History View** ([CPU History](/debugger/cpuhistory)): recent CPU operations.
- **BitMagic: Open The Memory Access View** ([Memory Access View](/debugger/memoryaccessview)): a visualisation of RAM reads, writes and execution, plus a value search.
- **BitMagic: Open The Layer View** ([Layer Viewer](/debugger/layerviewer)): what each VERA layer is rendering.
- **BitMagic: Open The Sprite Viewer** ([Sprite Viewer](/debugger/spriteviewer)): all 128 sprites and their attributes.
- **BitMagic: Open The CPU Profiler View** ([CPU Profiler](/debugger/cpuprofiler)): where in the frame your code runs, coloured by rule.

These related topics aren't separate views:

- [Watches and Breakpoints](/debugger/watchesandbreakpoints): expressions, conditional and hit-count breakpoints, and logpoints, in the standard VSCode debug panels.
- [Exceptions](/debugger/exceptions): stop when your program does something wrong, such as a failed file load or a misused SD card, or raise your own.
- [Multiline Template Code](/debugger/multiline-template-code): stepping through code generated from a macro string.
- [Copilot Tools](/mcpagent/copilottools): let GitHub Copilot Chat read sprites, layers, palette and memory from your running session.

For a ca65 program instead of `.bmasm` source, see [Debugging a ca65 Project](/ca65/debugging).

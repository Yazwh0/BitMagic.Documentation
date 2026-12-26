---
layout: page
title: Snapshots
permalink: /debugger/snapshots
description: Save the whole machine at a moment, go back to it as often as you like, and keep it in a file.
---
# Snapshots

A snapshot is the whole machine at a moment: the CPU, RAM and banked RAM, VERA (including what's on screen), the other chips and the call stack. Go back to one as often as you like to try something again from the same point, or save it to a file to keep it, share it, or read it with your own tools.

## Taking a snapshot

In the [Frame Control view](/debugger/framecontrol), press the camera button. It works while the program is running as well as when it's paused, and running carries on afterwards.

Snapshots are listed under the image, newest first, with a picture of the screen, the frame, where the beam was and where the program was. Each one can be renamed or deleted from the buttons beside it.

## Going back to one

Double click a snapshot to go back to it. If the program is running it's paused first, then the debugger stops at the restored point as if it had been stepped there, so you can carry on stepping, run, or restore again.

Your breakpoints aren't part of a snapshot, so whatever's set now is what's used after restoring.

## Saving and loading

Snapshots in the list only last for the debug session. To keep one, press its save button and choose where. You're asked whether to include the CPU's instruction history, as seen in [CPU History](/debugger/cpuhistory): without it the file is much smaller and quicker, and the history starts empty when it's restored.

To bring a file back, press the load button next to the camera. It's added to the list, and double clicking it restores it as before. A snapshot file can only be loaded by the same version of the emulator, and one saved with its history needs the same history size. If it was taken with a different ROM it still loads, with a warning, as the program may not run properly.

## What isn't included

- **The SD card**: restoring won't undo anything written to it since the snapshot, so a program that writes to the SD card could leave it out of step with the restored machine, or corrupt it.
- **The modem**: it carries on as it was, along with any connection. You're warned when you restore with the modem running.
- **The YM2151**: its state isn't saved, so FM sound may be wrong until the program next sets it up.

## The file

A `.x16snap` file is a zip, so you can open it to look inside or read it from your own tools:

| File | What it is |
| ---- | ---------- |
| `snapshot.json` | What the snapshot is: its name, when it was taken, the frame, clock and PC, the beam position, the ROM it was taken with, the VERA registers (including the ones behind DCSEL 1) and a list of the other files. |
| `screen.png` | The screen when it was taken. |
| `memory/ram.bin` | The 64K the CPU sees, including the I/O area. |
| `memory/vram.bin` | VERA's 128K of VRAM, with the palette at `$1FA00` and the sprite attributes at `$1FC00` in VERA's own format. |
| `memory/*.bin` | The other memory areas, such as banked RAM. `palette.bin` and `sprites.bin` are the emulator's own decoded copies. |
| `cpu_state.bin` | The emulator's internal state. Only the same version of the emulator can make sense of it. |

## From the command line

The [standalone emulator](/emulator#command-line) can save a snapshot each time your program reaches a `stp`, without a window and as fast as it can, which is handy for automated tests:

```text
X16E --prg TEST.PRG --snapshot-on-stp before.x16snap after.x16snap
```

Give one file for each `stp` you expect; it exits after the last. `--snapshot-history` includes the instruction history, and `--timeout` gives up if they haven't all been saved in time. See [Command line](/emulator#command-line) for the rest.

## In unit tests

A unit test can start from a snapshot, and save one when it fails to look at here. See [Unit Testing X16 Code](/unittesting#starting-from-a-snapshot).

## From an agent

An AI agent can do all of this through the [MCP server](/mcpagent): `take_snapshot`, `list_snapshots`, `get_snapshot`, `restore_snapshot`, `rename_snapshot` and `delete_snapshot`, and `save_snapshot` and `load_snapshot` for files.

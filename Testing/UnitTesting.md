---
layout: page
title: Unit Testing X16 Code
permalink: /unittesting
description: "Write unit tests for your X16 code in C#: run it in the emulator, start from a booted machine or a snapshot, load data and SD card files, and check memory by name."
---
# Unit Testing X16 Code

BitMagic's emulator can run your code inside an ordinary C# unit test. A test assembles some code, runs it to a `stp`, and checks what it did: registers, memory, VRAM, the screen. It's how BitMagic tests its own emulator, about 2,700 tests, and it works just as well for your program's routines.

A test can start from a blank machine, from a machine that has booted the ROM so the kernal is there to call, or from a snapshot you saved in the debugger. It can put data in memory or files on the SD card first, and it checks memory by the names in your code, not by addresses that move each time the program changes.

## Setting up a test project

Make an MSTest project, and add the test helper from NuGet:

```text
dotnet new mstest -n MyGameTests
cd MyGameTests
dotnet add package BitMagic.X16Emulator.TestHelper
```

The test helper comes with everything it needs, the emulator included. It uses MSTest 4, as a new project does, so an older test project has to move to 4 first.

The emulator is x64 only, so set the platform in the `.csproj`:

```xml
<PropertyGroup>
  <TargetFramework>net10.0</TargetFramework>
  <PlatformTarget>x64</PlatformTarget>
</PropertyGroup>
```

Then add `using BitMagic.X16Emulator.TestHelper;` and `using BitMagic.X16Emulator.Snapshot;` to your tests.

## A first test

{% include generated/unittesting-first-test.html %}

`X16Test.Code` assembles the code, puts it at `$0801` and runs it from `$0810`. `Run` carries on until the first `stp`, and fails the test if it stops any other way, for example at an unknown opcode or after 10 seconds.

**There's no BASIC header to add.** The test starts the CPU at `$0810` itself, so `.org $810` is all your code needs, in a template too. If you copy `BM.X16Header()` over from a program, keep a `.org $810` after it: without one your code starts at `$080d`, and the test would begin three bytes into it.

Tests run flat out, like X16E with `--warp`, and don't wait for the X16's clock.

Use `using var run`, as here. A run holds a whole X16, which takes a fair bit of memory, and that gives it back when the test finishes.

What comes back is the run. Its `Emulator` is the machine, stopped, so `run.Emulator.A`, `run.Emulator.Memory[0x9000]` and `run.Emulator.Vera.Vram` are all there to check. Names from your code can be used too:

| | |
| --- | --- |
| `run.Address("total")` | A name's value: a label's address, or a constant. |
| `run.Byte("total")` | The byte at a name. |
| `run.Word("score")` | The two bytes at a name, low byte first. |
| `run.Evaluate("table + 2")` | An expression, worked out with your names. |

A name can be given from any scope down, `total`, `player:x`, as long as only one name in the build ends that way; otherwise the test says which ones it could be. The machine's own names, such as `DATA0`, work as well.

## Setting registers and memory first

A routine often needs something to work on. `Setup` gives you the machine before the code runs, so you can set registers, flags, memory, VRAM or anything else on the `Emulator`:

{% include generated/unittesting-machine.html %}

It's done after a [saved state](#starting-from-a-saved-state) or any [data](#data-and-files) is loaded and before the code is, and the test then starts the CPU at `$0810`. What you set up is there when the run starts, so `Compare` doesn't count it as a change.

It's also the place for options. A `brk` normally stops the test, and fails it. To test your own `brk` handler, use `.Setup(e => e.Brk_Causes_Stop = false)`.

## Checking what changed

`run.Compare()` lists everything that changed since the run started: registers, flags, RAM, banked RAM, VRAM. Say what should have changed, and the last line fails the test if anything else did:

```csharp
run.Compare()
    .Is("total", 15)                  // by name
    .Is(Registers.A, 15)
    .Flags()                          // no CPU flags are set
    .StoppedAt(0x819, cycles: 10)
    .AssertNoOtherChangesExceptIo();
```

It's a good way to catch a routine writing somewhere it shouldn't. By name, there's `Is(name, value)`, `Is(name, bytes)`, `IsWord(name, value)` and `CanChange(name, length)`. A name in `$A000-$BFFF` is in banked RAM, in the bank selected at the time. The same checks take a `MemoryAreas` and an address, for memory without a name.

Some checks cover several things at once:

| | |
| --- | --- |
| `.Flags(CpuFlags.Zero, CpuFlags.Carry)` | These CPU flags are set, and all the others are clear. `Flags()` is for none set. |
| `.StoppedAt(0x819, cycles: 10)` | Where the code stopped, and how many cycles it took. After a `stp` that's the address after it, and the `stp`'s own cycles aren't counted. Leave `cycles` out if they don't matter. |
| `.Data0(0x1B002, step: 2, reads: 0x20)` | Where VERA's data port 0 is, how far it steps, and the byte waiting to be read. The step and the byte are optional. `Data1` is the same for port 1. |
| `.InterruptLines(irq: true)` | Whether anything is holding the CPU's IRQ and NMI lines. `InterruptLines()` is for neither. |

If you don't mind what a routine does to the flags, `IgnoreNumericCpuFlags()` lets zero, negative and overflow change. `CanChange` does the same for one flag, register or piece of memory, and `IgnoreStackHistory()` for what's left below the stack pointer after a `jsr`.

### The I/O registers

The registers at `$9F00-$9FFF` can change without your code touching them, and VERA's are only filled in once the machine starts running. So most tests should end with `AssertNoOtherChangesExceptIo`, which doesn't mind what happens there. You can still check one with `Is`.

If the I/O is what you're testing, end with `AssertNoOtherChanges` instead, which counts those changes too. `IgnoreVera()` and `IgnoreVia()` leave out just the part you're not interested in. Put a `stp` before the code being tested and use [`run.Run()`](#carrying-on) to carry on from it, so that VERA's registers are already filled in.

## Carrying on

A test doesn't have to stop at the first `stp`. `run.Run()` carries on to the next, and `Compare` then shows only what changed since. This is the usual shape: set up, `stp`, call the routine being tested, `stp`.

{% include generated/unittesting-carrying-on.html %}

There are two more ways to carry on:

- `run.RunTo("done")` runs until the CPU gets to a label, without a `stp` in the code. The address has to be in the first 40K of RAM.
- `run.RunFrames(10)` runs for ten frames. Handy for a program with its own main loop, such as a game started from a snapshot.

To run some different code in the same machine, give `Run` the emulator. Everything is left as the first run finished, apart from the new code at `$0801`:

```csharp
using var run = await X16Test.Code(initialise).Run();

var second = await X16Test.Code(update).Run(run.Emulator);

second.Compare().Is(MemoryAreas.Ram, 0x30, 6).AssertNoOtherChangesExceptIo();
```

The second run's `Compare` only has what the second run changed. The emulator still belongs to the first run, so the second doesn't need a `using`.

## Using the kernal

A blank machine has no ROM, so `jsr CHROUT` goes nowhere. To use the kernal, boot first:

{% include generated/unittesting-booted.html %}

`Booted` starts the machine the way your program would start on a real X16. It puts an `AUTOBOOT.X16` on the SD card, the ROM boots, BASIC loads and runs a small program, and the machine is saved at that program's `stp`. Your test's code is then loaded into that machine and run from `$0810`, with the kernal, BASIC and the interrupt handler all set up. Interrupts are on, as they would be, so the kernal's VSYNC handler runs during your test too.

Booting takes about half a second of the X16's time. It's done once per test run and kept, and also saved in `%LOCALAPPDATA%\BitMagic\test-cache`, so later runs don't boot again. A different ROM, a different version of the emulator or different setup code boots again by itself.

The ROM is found the way the emulator finds it: `X16TestBoot.RomFile` if you set it, then the `BITMAGIC_ROM` environment variable, then `%LOCALAPPDATA%\BitMagic\rom.bin`, where `X16E --fetch-rom` puts it. If there's no ROM, booted tests are inconclusive rather than failing, with a message saying how to get one. That keeps a build machine without a ROM green.

### Setting the machine up first

`Booted` can take some setup code of its own. It runs as the boot program, and the machine is saved at its `stp`:

{% include generated/unittesting-setup.html %}

BASIC does run this one, so it needs a header, but a `SYS 2064` is put in for you if you leave `$0801` to `$080F` empty, as here.

The setup is booted once and kept like the plain boot, so a slow setup only costs its time once.

## Starting from a saved state

Setting up for a test often takes longer than the test. Initialising a memory manager, a scheduler and a process, say, before testing one call. Do the setup once, save the machine, and start each test from it:

{% include generated/unittesting-saved-state.html %}

A saved state is the whole machine, and it doesn't change when the run it came from carries on, so every test starts from the same point. Its names come with it. Restoring one is a memory copy, a few milliseconds however long the setup took.

`X16Test.From(state)` on its own carries on from where the state was saved. Give it code with `.WithCode(...)` and the code is loaded into the saved machine and run from `$0810` instead, so it can use whatever the setup left in memory.

## Starting from a snapshot

Any [snapshot](/debugger/snapshots) saved from the debugger can be a test's starting point. Run your program in the debugger to the point you care about, a level loaded, a menu open, take a snapshot, save it into the test project, and:

```csharp
using var run = await X16Test.FromSnapshot("Snapshots/level3.x16snap").Run();
```

With no code, the program carries on from where the snapshot was taken, so you'll usually want `RunFrames` or `RunTo` next rather than waiting for a `stp`. A snapshot taken with a ROM needs the same ROM, which is found as for booting, or given with `.WithRom("rom.bin")`.

It works the other way too. `run.SaveToFile("failed.x16snap")` saves the machine as a snapshot, to load into the debugger's [Frame Control](/debugger/framecontrol) and look at when a test fails.

Snapshot files are compressed, a booted machine is about 50KB, so they're fine to check in with the tests.

## Data and files

Put data in the machine before the code runs:

| | |
| --- | --- |
| `.Load(bytes, MemoryAreas.Ram, 0x9000)` | Bytes into RAM. |
| `.Load("tiles.bin", MemoryAreas.Vram, 0x10000)` | A file into VRAM. |
| `.Load(bytes, MemoryAreas.BankedRam, 0x01A000)` | Banked RAM: the bank, then the address in it. Carries on into the next bank. |
| `.LoadPrg("ENGINE.PRG")` | A PRG, at the load address in its first two bytes. |
| `.SdCardFile("LEVEL1.BIN")` | A file on the SD card, for the kernal to `LOAD` or `OPEN`. |
| `.SdCardFile("LEVELS/L1.BIN", bytes)` | Bytes as a file on the card, folders and all. |
| `.SdCardFolder("TestFiles")` | Everything in a folder, and the folders in it. |

Data goes in after the starting state and before the code. Files on the SD card need the kernal to read them, so use them with `Booted`:

```csharp
using var run = await X16Test.Code(loadLevel).Booted().SdCardFile("LEVEL1.BIN", level).Run();
```

The card a booted test gets is laid out the same as the one it booted from, as the kernal remembers what it read from it, so different files on the card means a separate boot. That's also done once and kept.

## The WiFi card

`Wifi` fits the WiFi card at `$9FE0`. There's no real modem or network behind it. Give it a `MockZiModemHost` to play the modem's part, so you can send bytes to your code and see what it sends back:

```csharp
var modem = new MockZiModemHost();
modem.EnqueueInbound("OK\r\n"u8.ToArray());

using var run = await X16Test.Code(readReply).Wifi(modem).Run();

CollectionAssert.AreEqual("ATI\r\n"u8.ToArray(), modem.SentBytes.ToArray());
```

## Template code

`X16Test.Template` runs the code through the [template engine](/templateengine/) first, so tests can use C#, `import` your source files, and use libraries:

{% include generated/unittesting-template.html %}

An `import` is found from the folder the test runs in, usually `bin\Debug\net10.0` under the test project. So `..\..\..` is the test project's own folder, and `..\..\..\..\src` is a `src` folder next to it.

To test a library on its own, `X16Test.TemplateFiles` takes the files as text, by name, and runs `main.bmasm`. The files can import each other, and nothing has to be on disk:

```csharp
using var run = await X16Test.TemplateFiles(new Dictionary<string, string>
{
    ["main.bmasm"] = main,
    ["lib.bmasm"] = library
}).Run();
```

## Colours in VS Code

With the BitMagic extension installed, the X16 code in your tests is coloured as it is in a `.bmasm` file. That's done for strings given straight to `X16Test`, and for the `.bmasm` files in `TemplateFiles`. For a string anywhere else, such as a constant, put `/*lang=bmasm*/` in front of it. Any kind of string will do:

{% include generated/unittesting-colours.html %}

If the code stays one colour, it's because Microsoft's C# extension colours strings as well, and with some themes, VS Code's own included, its colour wins. To see BitMagic's, turn those colours off for C# in your `settings.json`. You'll lose a little of the other C# colouring:

```json
"[csharp]": {
    "editor.semanticHighlighting.enabled": false
}
```

## Quick reference

| Starting | |
| --- | --- |
| `X16Test.Code(code)` | Assemble and run code on a blank machine. |
| `X16Test.Template(code)` | The same, through the template engine. |
| `X16Test.TemplateFiles(files, main)` | The same, from several files that import each other. |
| `X16Test.Boot(setup)` | Start from the ROM booted, with optional setup code. |
| `X16Test.From(state)` | Start from a state saved by an earlier run. |
| `X16Test.FromSnapshot(file)` | Start from a `.x16snap`. |

| Before running | |
| --- | --- |
| `.Booted()`, `.Booted(setup)` | Boot first. |
| `.WithCode(code)`, `.WithCode(code, template: true)` | The code to run, when starting from a state or snapshot. |
| `.WithRom(file)` | The ROM to use. |
| `.WithCpu("WDC65c816")` | The CPU to build for and run on. |
| `.Setup(e => ...)` | Set registers, memory or options before the code runs. |
| `.Wifi(modem)` | Fit the WiFi card, with a stand-in for the modem. |
| `.Load(...)`, `.LoadPrg(...)`, `.SdCardFile(...)`, `.SdCardFolder(...)` | Data and files. |
| `.Expect(EmulatorResult.BrkHit)` | Stop some other way than a `stp`. |
| `.Run()` | Run to the first `stp`. |
| `.Run(emulator)` | The same, in an emulator you already have. |

| After | |
| --- | --- |
| `run.Run()`, `run.RunTo(name)`, `run.RunFrames(n)` | Carry on. |
| `run.Address(name)`, `run.Byte(name)`, `run.Word(name)`, `run.Evaluate(expression)` | Names. |
| `run.Compare()` | What changed since the run started. |
| `run.SaveState()`, `run.SaveToFile(file)` | Keep the machine. |
| `run.Template` | What the template engine made, for a template. |
| `run.Emulator` | The machine itself. |

| Checking, after `Compare()` | |
| --- | --- |
| `.Is(...)`, `.IsWord(name, value)` | A name, register, flag or piece of memory has this value. |
| `.Flags(...)` | These flags are set, the rest are clear. |
| `.StoppedAt(address, cycles)` | Where it stopped, and how long it took. |
| `.Data0(address, step, reads)`, `.Data1(...)` | VERA's data ports. |
| `.InterruptLines(irq, nmi)` | The IRQ and NMI lines. |
| `.CanChange(...)` | This can change, to anything. |
| `.IgnoreNumericCpuFlags()`, `.IgnoreStackHistory()` | The zero, negative and overflow flags, or old data below the stack pointer, can change. |
| `.IgnoreIo()`, `.IgnoreVera()`, `.IgnoreVia()` | All the I/O registers, or just VERA's or the first VIA's, can change. |
| `.AssertNoOtherChanges()` | Do the checks, and fail if anything else changed. |
| `.AssertNoOtherChangesExceptIo()` | The same, but the I/O registers can have changed. |
| `.Assert()` | Only do the checks, whatever else changed. |

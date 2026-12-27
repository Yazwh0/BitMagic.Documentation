---
layout: page
title: Unit Testing X16 Code
permalink: /unittesting
description: "Write unit tests for your X16 code in C#: run it in the emulator, start from a booted machine or a snapshot, load data and SD card files, and check memory by name."
---
# Unit Testing X16 Code

BitMagic's emulator can run your code inside an ordinary C# unit test. A test assembles some code, runs it to a `stp`, and checks what it did: registers, memory, VRAM, the screen. It's how BitMagic tests its own emulator, about 2,600 tests, and it works just as well for your program's routines.

A test can start from a blank machine, from a machine that has booted the ROM so the kernal is there to call, or from a snapshot you saved in the debugger. It can put data in memory or files on the SD card first, and it checks memory by the names in your code, not by addresses that move each time the program changes.

## Setting up a test project

Make an MSTest project, and add the test helper and the emulator from NuGet:

```text
dotnet new mstest -n MyGameTests
cd MyGameTests
dotnet add package BitMagic.X16Emulator.TestHelper
dotnet add package BitMagic.X16Emulator
```

The emulator is x64 only, so set the platform in the `.csproj`:

```xml
<PropertyGroup>
  <TargetFramework>net10.0</TargetFramework>
  <PlatformTarget>x64</PlatformTarget>
</PropertyGroup>
```

Reference `BitMagic.X16Emulator` directly, as above, even though the test helper depends on it: the emulator's native core comes with it and NuGet only copies it for a direct reference.

Then add `using BitMagic.X16Emulator.TestHelper;` and `using BitMagic.X16Emulator.Snapshot;` to your tests.

## A first test

```csharp
[TestMethod]
public async Task AddsTen()
{
    var run = await X16Test.Code("""
        .machine CommanderX16R40
        .org $810
            lda #5
            clc
            adc #10
            sta total
            stp
        .total:
            .byte 0
        """).Run();

    Assert.AreEqual(15, run.Byte("total"));
}
```

`X16Test.Code` assembles the code, puts it at `$0801` and runs it from `$0810`. `Run` carries on until the first `stp`, and fails the test if it stops any other way, for example at an unknown opcode or after 10 seconds.

What comes back is the run. Its `Emulator` is the machine, stopped, so `run.Emulator.A`, `run.Emulator.Memory[$9000]` and `run.Emulator.Vera.Vram` are all there to check. Names from your code can be used too:

| | |
| --- | --- |
| `run.Address("total")` | A name's value: a label's address, or a constant. |
| `run.Byte("total")` | The byte at a name. |
| `run.Word("score")` | The two bytes at a name, low byte first. |
| `run.Evaluate("table + 2")` | An expression, worked out with your names. |

A name can be given from any scope down, `total`, `player:x`, as long as only one name in the build ends that way; otherwise the test says which ones it could be. The machine's own names, such as `DATA0`, work as well.

## Checking what changed

`run.Compare()` lists everything that changed since the run started: registers, flags, RAM, banked RAM, VRAM. Say what should have changed, and `AssertNoOtherChanges` fails the test if anything else did:

```csharp
run.Compare()
    .Is("total", 15)                  // by name
    .Is(Registers.A, 15)
    .IgnoreNumericCpuFlags()          // the flags adc and clc change
    .IgnoreVera().IgnoreVia()         // the I/O registers
    .AssertNoOtherChanges();
```

It's a good way to catch a routine writing somewhere it shouldn't. By name, there's `Is(name, value)`, `Is(name, bytes)`, `IsWord(name, value)` and `CanChange(name, length)`. A name in `$A000-$BFFF` is in banked RAM, in the bank selected at the time. The same checks take a `MemoryAreas` and an address, for memory without a name.

## Carrying on

A test doesn't have to stop at the first `stp`. `run.Run()` carries on to the next, and `Compare` then shows only what changed since. This is the usual shape: set up, `stp`, call the routine being tested, `stp`.

```csharp
var run = await X16Test.Code("""
    .machine CommanderX16R40
    .org $810
        jsr init
        stp
        jsr update
        stp
    ...
    """).Run();          // to the first stp, after init

run.Run();               // on to the second, after update

run.Compare().Is("frame", 1).IgnoreVera().IgnoreVia().AssertNoOtherChanges();
```

There are two more ways to carry on:

- `run.RunTo("done")` runs until the CPU gets to a label, without a `stp` in the code. The address has to be in the first 40K of RAM.
- `run.RunFrames(10)` runs for ten frames. Handy for a program with its own main loop, such as a game started from a snapshot.

## Using the kernal

A blank machine has no ROM, so `jsr CHROUT` goes nowhere. To use the kernal, boot first:

```csharp
var run = await X16Test.Code("""
    .machine CommanderX16R40
    .org $810
        lda #'A'
        jsr CHROUT
        stp
    """).Booted().Run();
```

`Booted` starts the machine the way your program would start on a real X16. It puts an `AUTOBOOT.X16` on the SD card, the ROM boots, BASIC loads and runs a small program, and the machine is saved at that program's `stp`. Your test's code is then loaded into that machine and run from `$0810`, with the kernal, BASIC and the interrupt handler all set up. Interrupts are on, as they would be, so the kernal's VSYNC handler runs during your test too.

Booting takes about half a second of the X16's time. It's done once per test run and kept, and also saved in `%LOCALAPPDATA%\BitMagic\test-cache`, so later runs don't boot again. A different ROM, a different version of the emulator or different setup code boots again by itself.

The ROM is found the way the emulator finds it: `X16TestBoot.RomFile` if you set it, then the `BITMAGIC_ROM` environment variable, then `%LOCALAPPDATA%\BitMagic\rom.bin`, where `X16E --fetch-rom` puts it. If there's no ROM, booted tests are inconclusive rather than failing, with a message saying how to get one. That keeps a build machine without a ROM green.

### Setting the machine up first

`Booted` can take some setup code of its own. It runs as the boot program, and the machine is saved at its `stp`:

```csharp
const string Setup = """
    .machine CommanderX16R40
    .org $810
        lda #$0e        ; lower case
        jsr CHROUT
        stp
    """;

var run = await X16Test.Code(test).Booted(Setup).Run();
```

The setup is booted once and kept like the plain boot, so a slow setup only costs its time once.

## Starting from a saved state

Setting up for a test often takes longer than the test. Initialising a memory manager, a scheduler and a process, say, before testing one call. Do the setup once, save the machine, and start each test from it:

```csharp
private static X16TestState _initialised = null!;

[ClassInitialize]
public static async Task Setup(TestContext _)
{
    var setup = await X16Test.Template("""
        import Scheduler="..\..\..\..\src\scheduler.bmasm";
        .machine CommanderX16R40
        .org $810
            jsr scheduler:initialise
            stp
            jsr scheduler:enable_process
            stp
        place code
        """).Run();                                 // to the first stp

    _initialised = setup.SaveState();
}

[TestMethod]
public async Task EnableProcess()
{
    var run = await X16Test.From(_initialised).Run();   // on from the first stp to the second

    run.Compare()
        .Is("scheduler:active", 1)
        .IgnoreNumericCpuFlags().IgnoreVera().IgnoreVia().IgnoreStackHistory()
        .AssertNoOtherChanges();
}
```

A saved state is the whole machine, and it doesn't change when the run it came from carries on, so every test starts from the same point. Its names come with it. Restoring one is a memory copy, a few milliseconds however long the setup took.

`X16Test.From(state)` on its own carries on from where the state was saved. Give it code with `.WithCode(...)` and the code is loaded into the saved machine and run from `$0810` instead, so it can use whatever the setup left in memory.

## Starting from a snapshot

Any [snapshot](/debugger/snapshots) saved from the debugger can be a test's starting point. Run your program in the debugger to the point you care about, a level loaded, a menu open, take a snapshot, save it into the test project, and:

```csharp
var run = await X16Test.FromSnapshot("Snapshots/level3.x16snap").Run();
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
var run = await X16Test.Code(loadLevel).Booted().SdCardFile("LEVEL1.BIN", level).Run();
```

The card a booted test gets is laid out the same as the one it booted from, as the kernal remembers what it read from it, so different files on the card means a separate boot. That's also done once and kept.

## Template code

`X16Test.Template` runs the code through the [template engine](/templateengine/) first, so tests can use C#, `import` your source files, and use libraries:

```csharp
var run = await X16Test.Template("""
    import Maths="..\..\..\..\src\maths.bmasm";
    .machine CommanderX16R40
    .org $810
        lda #@(6 * 7)
        jsr maths:double
        stp
    place code
    """).Run();
```

An `import` is found from the folder the test runs in, usually `bin\Debug\net10.0` under the test project. So `..\..\..` is the test project's own folder, and `..\..\..\..\src` is a `src` folder next to it.

## Quick reference

| Starting | |
| --- | --- |
| `X16Test.Code(code)` | Assemble and run code on a blank machine. |
| `X16Test.Template(code)` | The same, through the template engine. |
| `X16Test.Boot(setup)` | Start from the ROM booted, with optional setup code. |
| `X16Test.From(state)` | Start from a state saved by an earlier run. |
| `X16Test.FromSnapshot(file)` | Start from a `.x16snap`. |

| Before running | |
| --- | --- |
| `.Booted()`, `.Booted(setup)` | Boot first. |
| `.WithCode(code)`, `.WithCode(code, template: true)` | The code to run, when starting from a state or snapshot. |
| `.WithRom(file)` | The ROM to use. |
| `.Load(...)`, `.LoadPrg(...)`, `.SdCardFile(...)`, `.SdCardFolder(...)` | Data and files. |
| `.Expect(EmulatorResult.BrkHit)` | Stop some other way than a `stp`. |
| `.Run()` | Run to the first `stp`. |

| After | |
| --- | --- |
| `run.Run()`, `run.RunTo(name)`, `run.RunFrames(n)` | Carry on. |
| `run.Address(name)`, `run.Byte(name)`, `run.Word(name)`, `run.Evaluate(expression)` | Names. |
| `run.Compare()` | What changed since the run started. |
| `run.SaveState()`, `run.SaveToFile(file)` | Keep the machine. |
| `run.Emulator` | The machine itself. |

The older `X16TestHelper.Emulate` methods, which BitMagic's own tests use, are still there and work as before.

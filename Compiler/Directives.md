---
title: Directives
layout: page
permalink: /compiler/directives
description: "Reference for every .bmasm compiler directive: machine, segments, scopes, constants, data and debugging."
---
# Directives

Every directive starts with a `.`. Parameters are positional in the order shown, or given as `name=value` pairs. A lone `_` skips a positional parameter.

{% include generated/directives-segment-forms.html %}

- Separate parameters with spaces, commas or both.
- Quote a value that has a space or a comma in it, eg `filename="ROM TEST.BIN"`.
- `name = value` with spaces works as well as `name=value`.
- Named parameters can go anywhere, but each parameter can only be given once. A positional value fills the next position, even if that parameter was already given by name, so `.segment ROM address=$a000 $b000` is an error.

Mistakes are reported at the line, naming the parameter:

| Mistake | Error |
| --- | --- |
| A value in the wrong place | `'.segment' maxsize must be a number, but is 'ROMTEST.BIN'. Parameters go name, address, maxsize, filename, scope: use '_' to skip one, or give it by name, eg 'filename=ROMTEST.BIN'.` |
| A misspelt name | `'.segment' has no parameter 'fliename'. It takes name, address, maxsize, filename, scope.` |
| A parameter given twice | `'.segment' has 'address' twice.` |
| Too many values | `'.segment' takes name, address, maxsize, filename, scope, so 'extra' is one too many.` |

## Types

The type is not a type in any real sense. The compiler never checks it, and it plays no part in expressions, where a name always resolves to a plain address or value. It is used for two things only: reserving the right number of bytes, and telling the debugger how to show the variable (its size, whether it is an array, whether it is a pointer).

`.var`, `.constvar` and `.padvar` take a type. The base types are:

| Type | Size | Meaning |
| ---- | ---- | ------- |
| `byte` / `sbyte` | 1 | Unsigned / signed 8-bit value. |
| `short` / `ushort` | 2 | Signed / unsigned 16-bit value. |
| `int` / `uint` | 4 | Signed / unsigned 32-bit value. |
| `long` / `ulong` | 8 | Signed / unsigned 64-bit value. |
| `string` | *n* | A run of bytes, one per character. |
| `proc` | 2 | The address of a procedure. |
| `ptr` | 2 | A bare 2-byte address, with no target type. |

**Arrays** put the count in square brackets. `byte[16]` is sixteen bytes; `int[4]` is four 32-bit values; `string[10]` is a fixed ten-byte string.

**Pointers** are the word `ptr` after a type: `byte ptr`, `ushort ptr`, `string ptr`. A pointer is always a 2-byte word holding the address of a value of that type.

{% include generated/directives-typed-pointers.html %}

Array and pointer combine, with the bracket first: `byte[16] ptr` is an array of sixteen `byte` pointers (32 bytes), not one pointer to a sixteen-byte block. Put `ptr` before the bracket and the bracket is ignored.

A [struct](#structs) is a type too, and takes arrays and pointers the same way: `Sprite`, `Sprite[8]`, `Sprite ptr`.

## Machine and CPU

The machine and CPU normally come from the [project file](/debugger/projectfile#machine-and-cpu), and a file doesn't need to say. These are for a `.bmasm` file you build or run on its own.

{% include generated/directives-cpu.html %}

### .machine

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `name` | string | `CommanderX16`, one version of it such as `CommanderX16R48`, or `NoMachine` for no names but your own. |

The machine the code is for, whose names it can use, such as `VERA` and `CHROUT`. It's `CommanderX16` if there's no `.machine` or `.cpu`.

### .cpu

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `name` | string | `WDC65c02` or `WDC65c816`. |

The CPU the code is for. If it isn't given it's the machine's own, a 65c02 on the X16. With a `.cpu` and no `.machine` you don't get the X16's names, so give both.

In a project, a file that has one of these has to agree with `project.json`, or it's an error.

### .a8, .a16, .i8, .i16

No parameters. For a 65816, say what size `A` (`.a8`, `.a16`) or `X` and `Y` (`.i8`, `.i16`) are from here on, where the compiler can't work it out. They don't change the CPU. See [Use 16 bit registers](/compiler/65816#use-16-bit-registers).

## Segments

See [Segment](/compiler/segment) for the full picture.

### .segment

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `name` | string | false | Segment name. If it already exists, switches to it and applies any other parameters given. |
| `address` | number | true | Start address. Only settable before the segment has data; can't be changed once set explicitly. If omitted, follows on from the current segment. |
| `maxsize` | number | true | Maximum size. The compiler errors if the segment grows past this. No limit if omitted. |
| `filename` | string | true | File to write for this segment. |
| `scope` | string | true | Also switches to this scope, a shortcut for a `.segment` followed by a `.scope`. Without it, `.segment` switches to the `Main` scope. |

{% include generated/directives-segment.html %}

### .segmentdefine

Takes the same parameters as `.segment`, apart from `scope`, and defines or updates the segment the same way, but doesn't switch to it: the current segment, scope and procedure stay as they are. Giving it a `scope` is a build error, since a scope only applies when switching; give it on the `.segment` instead. [`!segment`](/compiler/segment#define-the-memory-map-in-one-place) becomes `.segmentdefine`.

### .endsegment

No parameters. Switches back to the `Main` segment and the `Main` scope.

## Scopes and procedures

See [Scope](/compiler/scope) for how names are resolved.

### .scope

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive: the default for names declared in the scope. Set by the first `.scope` for the name; defaults to `public`. See [Private scopes](/compiler/scope#private-scopes). |
| `name` | string | true | Scope name. If omitted, an anonymous name is generated. A scope with a `visibility` needs a name. |

Opens a named constant scope. Scopes are a flat namespace under `App`; they do not nest. A scope is also the boundary for [public and private](/compiler/scope#public-and-private) names: everything in a scope can use every name in it.

{% include generated/scope-private.html %}

### .endscope

No parameters. Returns to the enclosing procedure's scope.

### .proc

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `name` | string | true | Procedure name. If omitted, an anonymous name is generated. A private procedure needs a name. |
| `a8`, `a16`, `i8`, `i16`, `any`, `returns` | keywords | true | For a 65816, after the name: the register sizes it's called with and returns with. See [Say what a procedure needs](/compiler/65816#say-what-a-procedure-needs). |

A named block with its own scope and an entry-point constant of the same name, so `jmp myproc` works. Procedures **can** be nested: a `.proc` inside a `.proc` becomes a child of it.

{% include generated/directives-proc.html %}

### .entry

No parameters. Moves the procedure's entry point to this line, so `jsr myproc` lands here rather than at the `.proc`. Useful for declaring `.padvar`s at the top of a procedure without calling into them. Any code above `.entry` is still part of the procedure, but can only be reached by falling into it. Only allowed once per procedure, and only inside a `.proc`.

{% include generated/directives-entry.html %}

### .endproc

No parameters. Closes the current procedure and adds an `endproc` constant pointing just past its code, useful for placing data after it.

## Constants and variables

### .const

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `visibility` | keyword | Optional: `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `name` | string | Constant name. |
| `value` | expression | Value. See [Expressions](/compiler/expressions). |

Defines a named constant. A single line can define several, and a `public` or `private` keyword applies to them all:

{% include generated/directives-const.html %}

### .var

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `type` | type | false | See [Types](#types). |
| `name` | string | false | Variable name. |
| `value` | expression | true | Initial value. Defaults to `0`. |

A way to put typed data into the segment. It reserves space for the variable **and writes its initial value**, then advances the segment write position past it.

{% include generated/directives-var.html %}

### .constvar

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `type` | type | false | See [Types](#types). |
| `name` | string | false | Name. |
| `value` | expression | true | Address the pointer holds. Defaults to `0`. |

Defines a typed constant that points at an address: a typed alias for a fixed location, such as a hardware register or a zero-page slot. No data is written.

{% include generated/directives-constvar.html %}

### .padvar

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `type` | type | false | See [Types](#types). |
| `name` | string | false | Name. |

Reserves space for a typed variable and advances the segment write position by its size, but writes **no** data. It is for uninitialised storage, so it belongs in a segment with no filename (a BSS area), where you are only carving RAM into named slots rather than producing bytes for a file. Using it in a segment that is written to disk would pad the file with blank bytes.

{% include generated/directives-padvar.html %}

### .export

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to `public`, even in a private scope. See [Public and private](/compiler/scope#public-and-private). |
| `name` | string | false | The new name. |
| `value` | name or expression | false | A name, resolved like any other, or an [expression](/compiler/expressions). An `=` before it is optional. |

Gives an existing name a second, usually public, name. It can open up anything in its own [scope](/compiler/scope), whatever its visibility: labels, operand labels, private procedures, constants and variables, and `endproc`. When the value is a name, the new name has the same value and type as the original. When it's an expression that starts with a name and adds or subtracts, it has that name's type; any other expression gives a constant. See [Exporting a name](/compiler/scope#exporting-a-name).

{% include generated/directives-export.html %}

### Using a variable's address

A variable's name is its address, so `lda count` reads the variable and `lda #count` loads its address. That's nearly always a slip, so:

- **In zero page**, the address fits in a byte and it builds, with a warning: `'count' is a variable at $22, so '#count' is its address, not its value. Use 'lda count' for the value, or '#<count' if you want the address.`
- **Anywhere else**, it doesn't fit, and the build fails saying so: `'ram_value' is a variable at $8000, so '#ram_value' is its address, which doesn't fit in a byte.`

When you do want the address, say so with `<` or `>`, which take its low or high byte. Some kernal routines want one, for example `mouse_get` takes the zero-page address to write to in X.

{% include generated/directives-variable-address.html %}

This applies to `.var` and `.padvar`, and to `.constvar`, as that names a fixed address too. For a plain number, such as a RAM bank, use `.const`. Constants, labels and the machine's names such as `DC_SEL_2` are often meant as numbers, so `lda #DC_SEL_2` is left alone.

## Structs

A struct names a layout of fields. Defining one emits nothing; using it as a [type](#types) reserves its size and gives every field a name, so the code, the Variables view and the hovers all see the fields rather than a run of bytes.

### .struct

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. A private struct can't be used as a type outside its scope. See [Public and private](/compiler/scope#public-and-private). |
| `name` | string | false | The struct's name, used as the type. |

Starts a struct. Each field is a `.padvar` up to `.endstruct`, laid out in order with no padding. Nothing else can go inside: code, data, labels and other directives are an error. A field can be any type, including another struct, an array or a pointer, but can't be called `structsize`, and a struct can't contain itself (a pointer to itself is fine).

Fields are always public. A struct can be defined in a scope or inside a procedure, and its name is found like any other name.

When the struct ends it defines constants: `Name:structsize` is its size, and `Name:field` is each field's offset, with nested structs' fields too (`Node:pos:y`). The struct's name on its own is also its size.

{% include generated/directives-struct.html %}

### .endstruct

Ends the struct.

### Using the fields

An instance's name is its address, as for any variable, and each field is `instance:field`, the same [scope path](/compiler/scope) a procedure's names use. From another procedure, put that procedure's name first, as you would for its other names: `game:player:frame`.

For an array of structs, the fields are the first element's. Add `Name:structsize` times the index for another, or put that in an index register.

{% include generated/directives-struct-fields.html %}

A pointer to a struct (`Sprite ptr`) is 2 bytes. Its fields only have an address when the code runs, so `current:frame` is an error: use the field's offset with an indirect load instead.

{% include generated/directives-struct-pointer.html %}

Fields that are structs chain their names, and a struct can hold a pointer to its own type, which is how a list or a tree is built.

{% include generated/directives-struct-nested.html %}

### Giving a struct values

`.var` takes a struct's values in field order, separated by commas. An array field takes as many values as it has elements, and a nested struct takes its own fields' values. Anything left out is 0; too many values is an error.

For an array of structs, or to give a nested struct or an array field its values on their own, put them in brackets. Each group fills one element and is zero filled on its own. A group needs a comma in it: `(5)` is just the value 5.

{% include generated/directives-struct-var.html %}

### .union

Inside a struct, the fields between `.union` and `.endunion` share the same bytes: they all start where the union does, and the struct carries on after the largest of them. A union can't hold another union, and needs at least one field. Given values with `.var`, a union takes one value, for its first field.

{% include generated/directives-struct-union.html %}

### .endunion

Ends the union.

### Structs over a fixed address

`.constvar` with a struct names a layout over an address that's already there, such as hardware registers, without reserving anything. As for any `.constvar`, it isn't listed in the Variables view.

{% include generated/directives-struct-constvar.html %}

### The machine's registers

The X16 machine already has structs over its hardware:

| Instance | Type | Address | Fields |
| --- | --- | --- | --- |
| `VERA` | `VeraRegisters` | `$9F20` | VERA's register names, so `VERA:CTRL` is `CTRL`. |
| `VIA1` | `ViaRegisters` | `$9F00` | The VIA's, without the `V_`, so `VIA1:PRB` is `V_PRB`. |
| `YM` | `YmRegisters` | `$9F40` | `ADDRESS` and `DATA`. |
| `KERNAL` | `KernalRegisters` | `$02` | The kernal's registers `r0` to `r15` (`ushort`), and their bytes `r0L`, `r0H` and so on. In zero page, so they assemble as zero page. |

Where VERA's DCSEL banks put several registers at one address they're a union, so `VERA:DC_VIDEO`, `VERA:DC_HSTART` and `VERA:FX_CTRL` are all `$9F29`.

They only add names. The plain names are unchanged, and a name of your own wins over the machine's, even one you define later in the file: a `.proc VERA` or a label `VIA1:` in your code works as it did.

{% include generated/directives-struct-registers.html %}

### .vramvar

| Parameter | Type | Optional | Description |
| --------- | ---- | -------- | ----------- |
| `visibility` | keyword | true | `public` or `private`, straight after the directive. Defaults to the scope's default, normally `public`. See [Public and private](/compiler/scope#public-and-private). |
| `type` | type | false | See [Types](#types). A struct, an array of them, or any other type. |
| `name` | string | false | Name. |
| `value` | expression | false | The address in VRAM, up to `$1FFFF`. |

Names a typed location in VRAM, such as the sprite attributes or a tile map, without reserving anything. The CPU can't reach VRAM, so an instruction can't use the name as an address (`lda sprites:x` is an error), but its address works in any expression, which is how you point VERA at it. In the debugger it's listed in the Variables view and read from VRAM, so `sprites` below expands to all 128 sprites with their current values, and they can be edited there.

{% include generated/directives-vramvar.html %}

In the debugger, a struct expands in the Variables view to its fields, an array of structs to its elements and a pointer to the fields where it points now (`null` if it's 0), so a list can be walked by expanding `next`. Fields and pointers can be edited there. Hovering a struct's name shows its layout, and hovering an instance shows its fields' values.

## Segment layout

`.org`, `.pad` and `.align` each take one [expression](/compiler/expressions): the rest of the line up to a comment, spaces included, eg `.pad MAX_ITEMS * 4`. They move everything after them, so the value has to be known where it's used: numbers, and constants defined above the line. A constant defined further down is an error.

### .org

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `address` | expression | Address to advance the write position to. |

Moves the segment write position forward to `address`. Errors if the position is already past it.

{% include generated/directives-org.html %}

### .pad

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `size` | expression | Number of bytes to skip. |

Advances the write position by `size` bytes.

{% include generated/directives-pad.html %}

### .align

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `boundary` | expression | Alignment boundary. |

Advances the write position until it is a multiple of `boundary`.

{% include generated/directives-align.html %}

## Data

### .byte

Emits one or more bytes.

{% include generated/directives-byte.html %}

### .word

Emits one or more 16-bit words, little-endian.

{% include generated/directives-word.html %}

### .code

Emits raw bytes exactly like `.byte`. The output is identical; the difference is how the debugger treats them. `.code` bytes are disassembled as instructions, `.byte` bytes are shown as data.

Use it when you are producing instruction bytes directly rather than writing mnemonics: opcodes emitted by a [template](/templateengine/), a hand-encoded instruction, or a patch table the CPU will jump into. Anything that gets executed should be `.code` or a normal opcode line, so that stepping and the disassembly view line up.

{% include generated/directives-code.html %}

## Debugging directives

These affect a debug session, not the output binary.

### .breakpoint

No parameters. Sets a breakpoint on the next line, the same as clicking the gutter there.

### .stop

No parameters. Marks the next line as a place the debugger may stop while stepping. Use it inside a `.nostop` block to poke a hole where you do want to land.

### .nostop

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `enabled` | bool | `true` to start skipping, `false` to stop. |

Turns "don't stop here" on or off for the lines that follow. While it is on, stepping runs through those lines without landing on them, except where a `.stop` says otherwise. Useful for wrapping boilerplate or a macro's output.

### .log

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `message` | string or expression | What to write to the Debug Console. |

Writes a message to the Debug Console just before the next line runs, and carries on. It's a [logpoint](/debugger/watchesandbreakpoints#logpoints) that lives in the code.

In quotes it's a message, with any expressions in `{ }`. Without quotes it's a single expression, shown with its value:

{% include generated/directives-log.html %}

The expressions are the same as for [watches](/debugger/watchesandbreakpoints), and can use the constants and labels that can be seen from that point in the code. A name that doesn't exist gives an error in the message, but a misspelt member of something that does, eg `CPU.Q`, is just blank.

Each `.log` stops the emulator for a moment, so one in a busy loop will slow the program down. Messages show while stepping too, other than for lines in a [`.nostop`](#nostop) block being stepped through.

### .exception

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `message` | string or expression | Optional. The text to show with the exception. |

Raises a debugger exception at this point, so an exception breakpoint can catch it. Use it to flag an error path. The message is written the same way as for [`.log`](#log), and is also written to the Debug Console.

{% include generated/directives-exception.html %}

### .debugload

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `filename` | string | The file whose debug info to apply. |
| `address` | number | Where that file now sits in memory. |

Tells the debugger that your program has loaded `filename` into memory at `address`, so it applies that file's symbols and source map there. It does not load the file.

The debugger picks up files loaded through the KERNAL on its own. `.debugload` is for the cases it can't see: a program that loads code with its own SD-card routine, a custom loader, or a copy from a cartridge. Put it on the line after the load has finished.

### .capturevideo

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `action` | `start`, `stop` or `call` | What to do. |
| `filename` | string | Optional. The MP4 to write, relative to the project. Not for `stop`. |

Records the display and audio to an MP4 when the next line runs. `start` begins a recording, `stop` finishes it, and `call`, on the first line of a routine, records until that call returns. Nothing is emitted into the binary. See [Video Recording](/debugger/videorecording).

{% include generated/directives-capturevideo.html %}

### .debugalias

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `type` | type | See [Types](#types). |
| `name` | string | The name to show in the debugger. |
| `value` | source | Where the value lives: a memory address or a CPU register. |

Adds a named variable to the debugger, of the given `type`, read from `value`. Nothing is emitted into the binary.

`value` is a source, not a number: it points at something the machine already holds and gives it a meaningful, typed name. The name follows the same [scope](/compiler/scope) rules as a label or constant, so a `.debugalias` inside a `.proc` belongs to that proc.

### .map

| Parameter | Type | Description |
| --------- | ---- | ----------- |
| `filename` | string | Source file to point at. |
| `line` | number | Line within that file. |

Redirects the source map for the following line to `filename` and `line`, so a stepped instruction jumps to the original source rather than the generated file. The [Template Engine](/templateengine/) emits this; it is not normally written by hand.

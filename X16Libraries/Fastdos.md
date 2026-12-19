---
layout: page
title: Fastdos
permalink: /x16libraries/fastdos
description: Fast file reading from the X16's SD card, talking to the card directly over SPI a sector at a time.
---
# Fastdos

Fast file reading from the SD card. Fastdos reads the FAT32 file system itself and talks to the card directly over SPI, rather than through the kernal. It hands you each 512 byte sector straight from `SPI_DATA`, so you can process the data as it arrives.

It's made for streaming data in while a program runs, such as with [Lz4](/x16libraries/lz4) and [Packer](/x16libraries/packer).

## How to build it

{% include generated/x16libraries-fastdos-build.html %}

| Name | Description |
| ---- | ----------- |
| `WithRamBank(bank)` | The RAM bank Fastdos keeps its data in. Default 2. |

`Create()...Build()` is optional. The code goes after your program's code, unless you place it yourself with `place FastDos.code`.

It uses 4 bytes of the ZP and the whole of its RAM bank. The bank holds the card's details, the current sector at `$ae00` and the open file's cluster chain, so don't use it for anything else. The bank number is `FastDos:temp_bank`.

## How to read a file

{% include generated/x16libraries-fastdos.html %}

The routines are in the *FastDos* scope. Apart from `initialise`, `RAM_BANK` must be Fastdos's bank when you call them.

While a file is being read, don't use the kernal's disk routines, as they share the SD card.

### FastDos:initialise

Reads the SD card's partition details and the current directory. Call it once, before anything else.

| | |
| - | - |
| **Input** | None. |
| **Output** | None. |
| **Changes** | `.A`, `.X`, `.Y`. `RAM_BANK` is set to Fastdos's bank. |

This uses the kernal, so call it while the kernal's disk routines still work normally. Everything after it talks to the card directly.

### FastDos:open_file

Opens a file in the current directory, and asks the card for its first sector.

{% include generated/x16libraries-fastdos-open.html %}

| | |
| - | - |
| **Input** | `.YYXX`: the filename, 11 characters of PETSCII in the 8.3 form, with the name padded with spaces. |
| **Output** | Carry clear: the file is open.<br>Carry set: the file wasn't found. |
| **Changes** | `.A`, `.X`, `.Y`. |

Call `wait_for_data` before reading the first sector.

### FastDos:wait_for_data

Waits for the card to be ready with the sector asked for.

{% include generated/x16libraries-fastdos-sector.html %}

| | |
| - | - |
| **Input** | None. |
| **Output** | The sector's 512 bytes are ready to read from `SPI_DATA`, followed by 2 CRC bytes. |
| **Changes** | `.A`. |

It waits with no time limit, so it won't return if the card never answers.

### FastDos:read_next_sector

Asks the card for the next sector of the file, following the cluster chain. Call `wait_for_data` before reading it.

| | |
| - | - |
| **Input** | The current sector has been read, including its 2 CRC bytes. |
| **Output** | None. |
| **Changes** | `.A`, `.Y`. |

### FastDos:fill_current_data

Reads the current sector into `FastDos:current_data`, at `$ae00`, instead of reading `SPI_DATA` yourself.

| | |
| - | - |
| **Input** | `wait_for_data` has returned. |
| **Output** | The sector's 512 bytes at `$ae00`. |
| **Changes** | `.A`, `.X`. |

It also reads the CRC bytes and deselects the card.

### FastDos:check_eof

Checks whether the whole file has been read.

| | |
| - | - |
| **Input** | None. |
| **Output** | Carry set: the read position is at or past the end of the file's cluster chain. |
| **Changes** | `.A`. |

This works in clusters, not bytes. `FastDos:file_size` has the file's size in bytes.

### FastDos:snap_current_position

Saves the read position, to go back to with `move_to_snap`.

| | |
| - | - |
| **Input** | None. |
| **Output** | None. |
| **Changes** | `.A`. |

### FastDos:move_to_snap

Goes back to the read position saved by `snap_current_position`.

| | |
| - | - |
| **Input** | None. |
| **Output** | None. |
| **Changes** | `.A`. |

Then call `open_current_sector` and `wait_for_data` to read from there.

### FastDos:open_current_sector

Asks the card for the current sector again.

| | |
| - | - |
| **Input** | None. |
| **Output** | None. |
| **Changes** | `.A`. |

## Example

The repository's [LibraryDev/Packer](https://github.com/Yazwh0/BitMagic.X16.Libraries/tree/main/LibraryDev/Packer) project uses Fastdos to stream a bundle of compressed files from the SD card.

---
title: Video Recording
layout: page
permalink: /debugger/videorecording
description: Record the X16's display and audio to an MP4, for the whole session or just the part your code marks.
---
# Video Recording

The debugger can record what the X16 shows and plays to an MP4, either for the whole session or from points you mark in your code. It's handy for sharing a demo, for a bug report, or for checking frame by frame what your code drew.

Recording needs [ffmpeg](https://ffmpeg.org/download.html). Put it on your `PATH`, or point `record.ffmpegPath` in the [project file](/debugger/projectfile#record) at it.

## How the recording is timed

Every frame VERA draws is recorded, with the audio played during it. The timing is the emulator's own, not your PC's clock, so:

- the video and audio stay in step whatever speed the emulator runs at;
- nothing is recorded while the debugger is stopped at a breakpoint or paused, so the video plays back without the gaps;
- a recording starts at the next frame boundary, and the frame rate is VERA's, 59.52fps.

The emulator only copies each frame and its audio; blending the layers, encoding and writing the file all happen on other threads. If the encoder can't keep up, the last frame is repeated rather than slow the emulator down. Set `record.lossless` if you'd rather it waited.

## Recording the whole session

Set `wholeSession` and the session is recorded from the first instruction until it ends.

```json
{
    "record": {
        "wholeSession": true,
        "path": "recordings/session-{date}.mp4"
    }
}
```

While the whole session is being recorded, `.capturevideo` in your code is ignored.

## Recording from your code

The `.capturevideo` directive marks where to start and stop. Like the other [debugging directives](/compiler/directives#debugging-directives) it emits nothing: the debugger acts when the next line runs, and the X16 never knows.

```bmasm
    jsr init_scene
    .capturevideo start "recordings/intro.mp4"
main_loop:
    jsr draw_frame
    dec frames
    bne main_loop
    .capturevideo stop        ; the MP4 is written in the background
```

To record a routine, put `.capturevideo call` on its first line. The recording stops when that call returns, so there's no matching stop to place.

```bmasm
.proc explosion
    .capturevideo call "recordings/explosion.mp4"
    ; ... every frame until the rts is recorded
    rts
.endproc
```

| Name | Type | Optional | Description |
| ---- | ---- | -------- | ----------- |
| `action` | `start`, `stop` or `call` | No | What to do. |
| `filename` | string | Yes | The MP4 to write, relative to the project. Not for `stop`. Defaults to `record.path`. |

If a recording is already running, a `start` or `call` is ignored with a note in the debug console, so it's safe inside a loop.

## Starting and stopping by hand

While a BitMagic session is running, the status bar has a camera button: click it to start recording, and the red *REC* to stop. The *BitMagic: Start Video Recording* and *Stop Video Recording* commands do the same. When the MP4 is written, VSCode offers to open it or show it in its folder.

Agents can record too, with the MCP's `start_video_recording` and `stop_video_recording` (see [AI Agents](/mcpagent)) or Copilot's `#x16StartVideoRecording` and `#x16StopVideoRecording`.

## File names

A path is relative to the project. Two placeholders keep recordings from overwriting each other:

- `{date}` becomes the date and time, eg `session-20261217-183002.mp4`;
- `{n}` becomes the first number that isn't taken, eg `capture-3.mp4`.

Without either, an existing file is replaced. The default is `recordings/capture-{n}.mp4`.

## If something goes wrong

The video and audio are written to two temporary files next to the MP4 (`.video.mkv` and `.audio.wav`), then joined when the recording stops. If ffmpeg fails at that point, the two files are kept and the debug console says where they are, so nothing is lost. A recording is also finished when the session ends.

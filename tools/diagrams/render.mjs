// Draws the diagrams on the CPU pages, in the site's colours, as Images/Cpu-*.png.
//
//   node tools/diagrams/render.mjs [path to chrome or edge]
//
// Commit the images it makes.

import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const images = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../Images");
const browser = [process.argv[2], "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/usr/bin/google-chrome"]
  .find((i) => i && existsSync(i));

const colour = { back: "#151515", box: "#1e1e1e", line: "#4a4a4a", text: "#eaeaea", muted: "#8f8f8f", green: "#b5e853", blue: "#63c0f5", yellow: "#e6db74", pink: "#ff79c6" };
const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

const text = (x, y, s, { size = 15, fill = colour.text, anchor = "middle", weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}">${escape(s)}</text>`;

const box = (x, y, w, h, label, { fill = colour.box, stroke = colour.line, ink = colour.text, size = 15, dash = "" } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="${dash}"/>` + text(x + w / 2, y + h / 2 + size * 0.36, label, { fill: ink, size });

const arrow = (x1, y1, x2, y2, stroke) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="2" marker-end="url(#${stroke.slice(1)})"/>`;

const page = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="Consolas, 'DejaVu Sans Mono', monospace">
<defs>${[colour.green, colour.blue, colour.yellow, colour.pink, colour.muted].map((c) => `<marker id="${c.slice(1)}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${c}"/></marker>`).join("")}</defs>
<rect width="${w}" height="${h}" fill="${colour.back}"/>${body}</svg>`;

function registers() {
  const byte = 92, h = 32, row = 42, top = 92;
  const rows = [
    ["A", [null, "A"], ["B", "A"]],
    ["X", [null, "X"], ["X, high", "X, low"]],
    ["Y", [null, "Y"], ["Y, high", "Y, low"]],
    ["SP", ["$01", "SP"], ["SP, high", "SP, low"]],
    ["PC", ["PC, high", "PC, low"], ["PC, high", "PC, low"]],
    ["D", null, ["D, high", "D, low"]],
    ["P", [null, "NV1BDIZC"], [null, "NVMXDIZC"]],
    ["DBR", null, [null, "DBR"]],
    ["PBR", null, [null, "PBR"]],
    ["E", null, [null, "E, one bit"]],
  ];
  let s = text(190, 40, "65c02", { size: 20, fill: colour.green, weight: 700 }) + text(510, 40, "65816", { size: 20, fill: colour.blue, weight: 700 }) +
    text(190, 64, "all 8 bit, other than PC", { size: 13, fill: colour.muted }) + text(510, 64, "new or wider in blue", { size: 13, fill: colour.muted });
  rows.forEach(([name, old, now], i) => {
    const y = top + i * row;
    [[old, 98, colour.green], [now, 418, colour.blue]].forEach(([cells, x, accent], which) => {
      if (!cells) return;
      s += text(x - 14, y + 21, name, { anchor: "end", fill: accent });
      cells.forEach((cell, c) => {
        if (cell === null) return;
        const added = which === 1 && (!old || old[c] === null || (name === "SP" && c === 0));
        s += box(x + c * byte, y, byte, h, cell, { size: 13, stroke: added ? colour.blue : colour.line, dash: which === 0 && cell === "$01" ? "4 3" : "", ink: which === 0 && cell === "$01" ? colour.muted : colour.text });
      });
    });
  });
  return page(660, top + rows.length * row + 14, s);
}

function directPage() {
  const cell = 66, h = 40, left = 24, y = 120;
  const fields = ["x", "y", "dx", "dy"];
  let s = text(left, 32, "D is the address of balls[1], so the same code works on it as on any other", { anchor: "start", fill: colour.muted, size: 14 });
  for (let ball = 0; ball < 3; ball++) {
    const start = left + ball * (cell * 4 + 12), chosen = ball === 1;
    s += text(start + cell * 2, y - 14, `balls[${ball}]`, { fill: chosen ? colour.green : colour.muted });
    fields.forEach((f, i) => { s += box(start + i * cell, y, cell, h, f, { stroke: chosen ? colour.green : colour.line, ink: chosen ? colour.text : colour.muted }); });
    if (!chosen) s += text(start, y + h + 18, `$${(0x957 + ball * 8).toString(16).toUpperCase().padStart(4, "0")}`, { anchor: "start", size: 12, fill: colour.muted });
  }
  const at = left + cell * 4 + 12;
  s += text(at, 64, "D = $095F", { fill: colour.yellow, anchor: "start" }) + arrow(at + 2, 72, at + 2, y - 4, colour.yellow);
  s += arrow(at + cell / 2, 232, at + cell / 2, y + h + 6, colour.green) + text(at + cell / 2, 254, "lda Ball:x", { fill: colour.green }) + text(at + cell / 2, 274, "D + 0", { size: 13, fill: colour.muted });
  s += arrow(at + cell * 2.5, 232, at + cell * 2.5, y + h + 6, colour.blue) + text(at + cell * 2.5, 254, "adc Ball:dx", { fill: colour.blue }) + text(at + cell * 2.5, 274, "D + 4", { size: 13, fill: colour.muted });
  return page(left * 2 + cell * 12 + 24, 296, s);
}

function vera() {
  const cell = 70, h = 38;
  let s = text(24, 32, "sta DATA0, with a 16 bit A", { anchor: "start", fill: colour.muted, size: 14 });
  s += text(60, 82, "A", { fill: colour.text }) + box(80, 58, cell, h, "$34", { stroke: colour.blue }) + box(80 + cell, 58, cell, h, "$12", { stroke: colour.green });
  s += text(80 + cell / 2, 50, "high", { size: 12, fill: colour.muted }) + text(80 + cell * 1.5, 50, "low", { size: 12, fill: colour.muted });
  s += box(330, 58, 190, h, "$9F23  DATA0", { stroke: colour.green }) + box(330, 114, 190, h, "$9F24  DATA1", { stroke: colour.blue });
  s += arrow(224, 77, 324, 77, colour.green) + text(274, 68, "first", { size: 13, fill: colour.green });
  s += `<path d="M115 98 V133" stroke="${colour.blue}" stroke-width="2" fill="none"/>` + arrow(115, 133, 324, 133, colour.blue) + text(220, 153, "one CPU cycle later", { size: 13, fill: colour.blue });
  const left = 150, y = 214;
  for (let i = 0; i < 6; i++) {
    const even = i % 2 === 0, now = i < 2;
    s += box(left + i * cell, y, cell, h, i === 0 ? "$12" : i === 1 ? "$34" : "", { stroke: even ? colour.green : colour.blue, dash: now ? "" : "4 3" }) + text(left + (i + 0.5) * cell, y + h + 18, `$0100${i}`, { size: 12, fill: colour.muted });
  }
  s += text(left - 14, y + 24, "VRAM", { anchor: "end" });
  s += `<path d="M520 77 H550 V178 H${left + cell / 2}" stroke="${colour.green}" stroke-width="2" fill="none"/>` + arrow(left + cell / 2, 178, left + cell / 2, y - 4, colour.green);
  s += `<path d="M425 152 V194 H${left + cell * 1.5}" stroke="${colour.blue}" stroke-width="2" fill="none"/>` + arrow(left + cell * 1.5, 194, left + cell * 1.5, y - 4, colour.blue);
  s += text(left, y + h + 44, "Both ports go up in twos, so the next store carries on from here", { anchor: "start", size: 13, fill: colour.muted });
  return page(640, 312, s);
}

const work = mkdtempSync(path.join(tmpdir(), "diagrams-"));
for (const [name, svg] of Object.entries({ "Cpu-Registers": registers(), "Cpu-DirectPage": directPage(), "Cpu-Vera16Bit": vera() })) {
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg);
  const html = path.join(work, `${name}.html`);
  writeFileSync(html, `<body style="margin:0;background:${colour.back}">${svg}</body>`);
  execFileSync(browser, ["--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", `--user-data-dir=${path.join(work, "profile")}`, `--window-size=${w},${h}`, `--screenshot=${path.join(images, `${name}.png`)}`, `file:///${html.replace(/\\/g, "/")}`], { stdio: "ignore" });
  console.log(`Images/${name}.png`);
}

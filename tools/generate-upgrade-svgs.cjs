// From the project root: node tools/generate-upgrade-svgs.cjs
// No build dependencies. Replay the client's actual zero-recoil drawing routines
// into a small SVG path writer so barrel skins and turret ordering stay in sync.
const fs = require("node:fs");
const vm = require("node:vm");
const read = file => fs.readFileSync(file, "utf8");
let codec;
vm.runInNewContext(read("js/12-part.js"), { module: { exports: (_, value) => codec = value } });
const packed = read("js/07-mockup-polyfill.js").split("=").slice(1).join("=").trim().replace(/;$/, "");
const mockups = JSON.parse(codec.decompressFromEncodedURIComponent(JSON.parse(packed)))[1];
function clean(m) {
    m.guns ??= [];
    m.turrets ??= [];
    m.layer ??= 0;
    m.direction ??= 0;
    m.offset ??= 0;
    m.shape ??= 0;
    m.color ??= 16;
    m.size ??= 1;
    m.realSize ??= 1;
    m.facing ??= 0;
    m.angle ??= 0;
    m.turrets.forEach(clean);
}
mockups.forEach(clean);

const client = read("js/32-mockup-polyfill.js");
function section(start, end) {
    const a = client.indexOf(start);
    const b = client.indexOf(end, a);
    if (a < 0 || b < 0) throw Error("Missing client renderer: " + start);
    return client.slice(a, b);
}
const round = n => Math.round(n * 100) / 100;
class Path2D {
    constructor(d = "") {
        this.d = Array.isArray(d) ? d[0] : d;
    }
}
class Svg {
    constructor() {
        this.parts = [];
        this.transform = "";
        this.beginPath();
    }
    save() { this.saved = this.transform; }
    restore() { this.transform = this.saved; }
    translate(x, y) { this.transform += "translate(" + round(x) + " " + round(y) + ")"; }
    scale(x) { this.transform += "scale(" + Number(x.toPrecision(6)) + ")"; }
    rotate(a) { this.transform += "rotate(" + round(a * 180 / Math.PI) + ")"; }
    beginPath() { this.d = ""; this.pathTransform = ""; }
    command(cmd, values) {
        if (!this.d) this.pathTransform = this.transform;
        this.d += cmd + values.map(round).join(" ");
    }
    moveTo(...v) { this.command("M", v); }
    lineTo(...v) { this.command(this.d ? "L" : "M", v); }
    quadraticCurveTo(...v) { this.command("Q", v); }
    bezierCurveTo(...v) { this.command("C", v); }
    closePath() { if (this.d) this.d += "Z"; }
    arc(x, y, r, a, b, ccw) { this.ellipse(x, y, r, r, 0, a, b, ccw); }
    ellipse(x, y, rx, ry, rot, a, b, ccw) {
        const point = t => [
            x + rx * Math.cos(t) * Math.cos(rot) - ry * Math.sin(t) * Math.sin(rot),
            y + rx * Math.cos(t) * Math.sin(rot) + ry * Math.sin(t) * Math.cos(rot)
        ];
        this.lineTo(...point(a));
        const full = Math.abs(b - a) >= 2 * Math.PI;
        const arc = t => this.command("A", [rx, ry, rot * 180 / Math.PI,
            !full && Math.abs(b - a) > Math.PI ? 1 : 0, ccw ? 0 : 1, ...point(t)]);
        if (full) arc(a + Math.PI);
        arc(b);
    }
    stroke(path) {
        const d = path ? path.d : this.d;
        if (!d) return;
        if (!/^[Mm][MmZzLlHhVvCcSsQqTtAaEe0-9+.,\s-]+$/.test(d)) throw Error("Invalid SVG: " + d.slice(0, 80));
        const transform = path ? this.transform : this.pathTransform;
        const attr = transform ? ' transform="' + transform + '" vector-effect="non-scaling-stroke"' : "";
        this.parts.push('<path d="' + d + '"' + attr + ' fill="' + this.fillStyle +
            '" stroke="' + this.strokeStyle + '"/>');
    }
    fill() {} // Both paints emitted in stroke(), with paint-order="stroke fill".
}
const sandbox = {
    mockups, Path2D, Array, imageCache: {}, config: { borderChunk: 3, mininumBorderChunk: 1 },
    safePositiveNumber: (n, fallback) => Number.isFinite(n) && n > 0 ? n : fallback,
    getColor: id => id, mixColors: c => c,
    setColors(ctx, c) { ctx.fillStyle = "F" + c; ctx.strokeStyle = "S" + c; },
    setColorsUnmix(ctx, c) { ctx.fillStyle = "F" + c; ctx.strokeStyle = "none"; },
    setColorsUnmixB(ctx, c) { ctx.strokeStyle = "S" + c; ctx.fillStyle = "none"; }
};
vm.runInNewContext(section("function getEntityImageFromMockup(", "global.clickables =") +
    section("let drawEntity = function", "function drawHealth(") +
    "\nthis.render = drawEntity;", sandbox);

const ids = new Set(mockups.flatMap(m => (m.upgrades || []).map(u => u.index)));
const groups = new Map();
for (const id of [...ids].sort((a, b) => a - b)) {
    const m = mockups[id];
    const svg = new Svg();
    const extent = Math.max(1, ...(m.position.points || []).map(p => Math.hypot(p.x, p.y)));
    const scale = 60 / (m.position.axis || 2 * extent);
    const image = sandbox.getEntityImageFromMockup(id, "team");
    sandbox.render(48 - scale * (m.position.middle?.x || 0), 48, image, 1, 1, scale / image.size, 0, true, svg);
    if (!svg.parts.length) {
        console.warn("No vector geometry", id, m.name, m.shape);
        continue;
    }
    const group = id >> 9;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push('<symbol id="t' + id + '" viewBox="0 0 96 96">' + svg.parts.join("").replace(/"([FS])(team|\d+)"/g, '"var(--$1$2, #839bb0)"') + "</symbol>");
}
const dir = "resources/upgrades";
fs.mkdirSync(dir, {recursive: true});
for (const [group, symbols] of groups) {
    fs.writeFileSync(dir + "/" + group + ".svg", '<svg xmlns="http://www.w3.org/2000/svg">\n' +
        symbols.join("\n") + "\n</svg>\n");
}
console.log([...groups.values()].flat().length, "upgrade previews in", groups.size, "sheets");

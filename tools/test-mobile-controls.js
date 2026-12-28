// node tools/test-mobile-controls.js [client source]
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = fs.readFileSync(process.argv[2] || 'js/32-mockup-polyfill.js', 'utf8').replaceAll('\r\n', '\n');
function section(start, end) {
  const i = src.indexOf(start), j = src.indexOf(end, i);
  assert.ok(i >= 0 && j > i, start);
  return src.slice(i, j);
}
const ui = section('global.clickables = function', 'global.statHover = 0;');
const buttons = section('function drawMobileButton(', 'return function (ratio)');
const draw = section('const size = spacing * 2;', 'drawMobileButton(8,') +
  src.match(/drawMobileButton\(8,.*;/)[0] + '\n}';
const input = section('class Canvas {', '/*let Canvas = function');
const place = kind => src.match(new RegExp('global[.]clickables[.]' + kind + '[.]place[(].*', 'g')).at(-1);
for (const [density, resolution, zoom, w, h] of [
  [3, 1, 0.75, 844, 390], [2, 0.75, 1.6, 390, 844],
  [2, 0.5, 1, 900, 450], [1, 1, 0.5, 800, 410],
]) {
  const ratio = density * resolution;
  const rect = { left: 19, top: 8, width: w - 15, height: h - 3 };
  const cv = { width: Math.floor(w * ratio), height: Math.floor(h * ratio),
    getBoundingClientRect: () => rect, addEventListener() {} };
  const sent = [], global = { mobile: true, gameStart: true, ratio, target: {},
    screenWidth: cv.width, screenHeight: cv.height,
    socket: { talk: (...args) => sent.push(args), cmd: { set() {} } },
    clearUpgrades: () => sent.push(['ignore']) };
  let matrix = { a: 1, d: 1, e: 0, f: 0 };
  const stack = [];
  const ctx = { save() { stack.push({...matrix}); }, restore() { matrix = stack.pop(); },
    translate(x,y) { matrix.e += x * matrix.a; matrix.f += y * matrix.d; },
    getTransform: () => matrix, fillRect() {}, strokeRect() {} };
  const env = vm.createContext({ global, window: {}, ctx, config: { classicHud: false }, hudLabel() {}, hudAccent: "#53d6fa", hudWhite: "#fff", hudInk: "#101c27", color: {}, getColor() {}, drawText() {},
    document: { getElementById: () => cv }, localStorage: { getItem() {} } });
  vm.runInContext([ui, buttons, input, 'new Canvas(true);'].join('\n'), env);
  const frame = () => vm.runInContext('{ const spacing = 20; ' + draw + ' }', env);
  function tap(x, y) {
    const event = { preventDefault() {}, changedTouches: [{ identifier: 7,
      clientX: rect.left + x * rect.width / cv.width,
      clientY: rect.top + y * rect.height / cv.height }] };
    cv.parent.touchStart.call(cv, event);
    cv.parent.touchEnd.call(cv, event);
  }
  frame();
  tap(40, cv.height - 40);
  assert.equal(global.mobileOptions, true, 'plus opens');
  frame();
  tap(120, cv.height - 40);
  tap(220, cv.height - 40);
  assert.deepEqual(sent.splice(0), [['t', 1], ['t', 0]]);
  tap(40, cv.height - 40);
  frame();
  tap(120, cv.height - 40);
  assert.deepEqual(sent, [], 'collapsed menu no longer catches taps');
  matrix.a = matrix.d = zoom;
  vm.runInContext('{let i=4, y=150, x=20, len=55, height=55; ' + place('upgrade') + '}', env);
  tap(177 * zoom, 47 * zoom);
  vm.runInContext('{let buttonLeft=70, buttonTop=160, m=70, h=14; ' + place('skipUpgrades') + '}', env);
  tap(105 * zoom, 167 * zoom);
  global.clickables.upgrade.hide();
  vm.runInContext('{let ticker=2, x=220, y=20, width=60, height=60, ratio=' + zoom + '; ' + place('stat') + '}', env);
  tap(250 * zoom, 50 * zoom);
  matrix.a = matrix.d = zoom * 1.4;
  global.carrierUI = { buttons: [{click: () => sent.push(['carrier'])}] };
  vm.runInContext('{let id=0,x=50,y=60,len=35; ' + place('carrier') + '}',env);
  tap(67 * zoom * 1.4, 77 * zoom * 1.4);
  assert.deepEqual(sent, [['U', 4], ['ignore'], ['x', 7], ['carrier']]);
}
console.log('Mobile controls passed across four display and HUD scales');
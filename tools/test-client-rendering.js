const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../js/32-mockup-polyfill.js'), 'utf8');
function block(from, to) {
  const start = source.indexOf(from);
  const end = source.indexOf(to, start);
  assert.ok(start >= 0 && end > start);
  return source.slice(start, end);
}

test('gun order includes overlays, is stable for ties and follows new mockup arrays', () => {
  const order = vm.runInNewContext(block('const drawOrders =', 'let drawEntity =') + 'gunDrawOrder');
  const guns = [{draw_z: 2}, {}, {draw_z: 2}, {draw_z: -1, recoil_source: 0}];
  const first = order(guns);
  assert.deepEqual([...first], [3, 1, 0, 2]);
  assert.equal(order(guns), first);
  assert.deepEqual([...order([{}, {draw_z: -1}])], [1, 0]);
  assert.deepEqual([...order([])], []);
});

test('live recoil remains independent between barrels and entities', () => {
  const make = vm.runInNewContext(block('const GunContainer =', 'function Status()') + 'GunContainer');
  const a = make(2), b = make(2);
  a.fire(1, 4);
  a.update();
  assert.ok(a.getPosition(1) > 0);
  assert.equal(a.getPosition(0), 0);
  assert.equal(b.getPosition(1), 0);
});

test('HUD reuses models without sharing turret transforms or stale team colors', () => {
  const child = {index: 1, guns: [{}], turrets: [], size: 2, realSize: 2};
  const parent = sizeFactor => ({guns: [], size: 10, realSize: 10, turrets: [{index: 1, sizeFactor}]});
  const mockups = [parent(0.25), child, parent(0.5)];
  const preview = vm.runInNewContext(block('function getEntityImageFromMockup', 'global.clickables = function') + 'getHudModel', {mockups});
  const first = preview(0, 4);
  assert.equal(preview(0, 4), first);
  assert.equal(preview(0, 7).color, 7);
  assert.equal(preview(2, 4).turrets[0].size, 5);
  assert.equal(first.turrets[0].size, 2.5);
  mockups[0] = parent(0.8);
  assert.equal(preview(0, 4).turrets[0].size, 8);
});

test('normal barrel corners match the original polar geometry', () => {
  const draw = vm.runInNewContext(block('function drawGun(', 'return function (x, y, instance, ratio, alpha)') + 'drawGun', {config: {}});
  const points = [];
  const ctx = {beginPath() {}, lineTo(x,y) {points.push([x,y]);}, closePath() {}, stroke() {}, fill() {}};
  for (const angle of [-3.2, 0, 1.2, 5]) for (const aspect of [-1.5, 0, 0.75, 1]) {
    points.length = 0;
    draw(ctx, 7, 9, 14, 5, aspect, angle, 0);
    const front = aspect > 0 ? 5 * aspect : 5;
    const rear = aspect > 0 ? 5 : -5 * aspect;
    assert.equal(points.length, 4);
    [front, -rear, rear, -front].forEach((height, i) => {
      const theta = angle + (i === 1 || i === 2 ? Math.PI : 0) + Math.atan2(height, 14);
      const radius = Math.hypot(height, 14);
      assert.ok(Math.abs(points[i][0] - (7 + radius * Math.cos(theta))) < 1e-10);
      assert.ok(Math.abs(points[i][1] - (9 + radius * Math.sin(theta))) < 1e-10);
    });
  }
});

test('minimap handles repeated IDs, order, removal, and between-packet easing', () => {
  const update = vm.runInNewContext(block('function updateMinimap(', 'global.clearUpgrades =') + 'updateMinimap',
    {lerp: (a, b, n) => a + n * (b - a)});
  const marker = (id, x) => ({id, x, y: 10, type: 3, size: 4, color: 2});
  const map = {server: [marker(1, 0), marker(2, 5), marker(3, 8)], display: []};
  update(map);
  const first = map.display[0];
  map.server = [marker(3, 10), marker(1, 100), marker(4, 30), marker(4, 40)];
  update(map);
  assert.deepEqual(map.display.map(m => m.id), [1, 3, 4]);
  assert.equal(first, map.display[0]);
  assert.equal(first.x, 10);
  assert.equal(map.display[2].x, 31);
  update(map);
  assert.equal(first.x, 19);
  assert.equal(map.display[2].x, 31.9);
  map.server = [];
  update(map);
  assert.equal(map.display.length, 0);
});

test('broadcast decoder separates world markers, team markers and scores', () => {
  const gui = { minimap: {}, leaderboard: {} };
  const convert = vm.runInNewContext('({' + block('newbroadcast: data =>', '                                    };') + '})',
    {gui, global: {gameWidth: 510, gameHeight: 255}});
  convert.newbroadcast([1, 1, 3, 25, 40, 2, 5, 6, 7, 1, 2, 30, 55, 4, 1, 7, 1000, 3, 'Player', 1, 2, 3]);
  assert.equal(gui.minimap.server.length, 2);
  assert.equal(gui.minimap.server[0].x, 50);
  assert.equal(gui.minimap.server[0].height, 7);
  assert.equal(gui.minimap.server[1].x, 60);
  assert.equal(gui.minimap.server[1].type, 0);
  assert.equal(gui.leaderboard.server[0].name, 'Player');
  assert.equal(gui.leaderboard.server[0].nameColor, 3);
});

test('text measurements follow scaled fonts and reset after fonts load', () => {
  let calls = 0;
  const events = {};
  const ctx = {
    measureText() { calls++; return {width: 70}; },
    save() {}, restore() {}, strokeText() {}, fillText() {}, scale() {},
    getTransform() { return {d: 1}; }
  };
  const {drawText, measureText} = vm.runInNewContext(
    block('const fontWidth = "bold"', 'function drawGuiRect(') + '({drawText,measureText})',
    {ctx, document: {fonts: {addEventListener(k, fn) { events[k] = fn; }}},
     config: {fontSizeBoost: 0, fontStrokeRatio: 5}, color: {black: '#000'}});
  const draw = align => drawText('Score', 10, 20, 14, '#fff', align);
  draw('left');
  assert.equal(calls, 0);
  draw('center');
  draw('right');
  assert.equal(measureText('Score', 14), 70);
  assert.equal(calls, 1);
  ctx.getTransform = () => ({d: 2});
  draw('center');
  assert.equal(calls, 2);
  events.loadingdone();
  draw('center');
  assert.equal(calls, 3);
});


test('only plain opaque circles use the simple draw path, preserving overlap order', () => {
  const calls = [];
  const ctx = {beginPath() {}, closePath() {}, arc(x) { calls.push(x); }, stroke() {}, fill() {}};
  const mockups = [{shape: 0, guns: [], turrets: [], size: 1, realSize: 1}];
  const paint = vm.runInNewContext(`(function (items, plainCircles = true) {
    const ratio = 1, y = 0, player = {};
    let circleColor = null;
    for (const [x, instance] of items.entries()) {
      const deathFade = instance.fading;
      ${block('const alpha = player.canSeeInvisible ?', 'if (instance.nameplate || instance.drawsHealth)')}
    }
  })`, {ctx, mockups, config: {borderChunk: 1, mininumBorderChunk: 1},
    mixColors: c => c, getColor: c => c, safePositiveNumber: n => n,
    setColors: (_, c) => calls.push('color ' + c), drawEntity: x => calls.push('full ' + x)});
  const bullet = {index: 0, alpha: 1, color: 4, guns: [], turrets: [],
    render: {size: 1, status: {getColor() {}, getBlend() {return 0;}}}};
  paint([bullet, bullet, {...bullet, invuln: true}, bullet, {...bullet, fading: true},
    {...bullet, alpha: 0.5}, {...bullet, guns: [{}]}, {...bullet, turrets: [{}]}]);
  paint([bullet], false);
  assert.deepEqual(calls, ['color 4', 0, 1, 'full 2', 'color 4', 3,
    'full 4', 'full 5', 'full 6', 'full 7', 'full 0']);
});

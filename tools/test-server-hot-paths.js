// Run with node --test tools/test-server-hot-paths.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../server.js'), 'utf8').replace(/\r\n/g, '\n');
function between(start, end) {
  const a = source.indexOf(start);
  const b = source.indexOf(end, a);
  assert.ok(a >= 0 && b > a, 'missing server code for ' + start);
  return source.slice(a, b);
}

test('cached reload adjustment follows changes to the body, master and barrel', () => {
  const classes = [{ __classKey: 'basic' }, { __classKey: 'director' },
    { PARENT: [{ __classKey: 'destroyer' }] }];
  const room = { manualOffset: 0 };
  let lookups = 0;
  const reduction = vm.runInNewContext([
    between('const getEntityRoot =', 'const deathScoreBonusConfig'),
    between('const isDestroyerLineClass =', 'const isMegaTrapperLineClass'),
    '({' + between('reloadReduction() {', 'liveButBetter() {') + '}).reloadReduction',
  ].join('\n'), { room, getClassFromIndex(i) { lookups++; return classes[i]; } });
  const root = { label: 'Basic', type: 'tank', index: 0 };
  const body = { master: root, index: 0, label: 'Turret' };
  const gun = { body, settings: { reload: 80, recoil: 2 }, label: '' };
  const check = expected => assert.equal(reduction.call(gun), expected);
  check(0);
  const first = lookups;
  assert.ok(first > 0);
  check(0);
  assert.equal(lookups, first);
  root.index = 2;
  check(24);
  root.isDominator = true;
  check(0);
  root.isDominator = false;
  root.index = 1;
  check(39);
  gun.settings.recoil = 1;
  check(0);
  gun.settings.recoil = 2;
  gun.settings.reload = 79;
  check(0);
  gun.label = 'Destroyer';
  check(24);
  gun.label = '';
  body.label = 'Overload';
  check(39);
  root.type = 'bullet';
  check(0);
  body.master = { label: 'Basic', type: 'tank', index: 12 };
  body.label = 'Turret';
  check(0);
  room.manualOffset = 10;
  check(24);
});

test('purge preserves entity order and array identity', () => {
  const entities = [{}, {isGhost: true}, {}, {}, {isGhost: true}];
  const alive = entities.filter(e => !e.isGhost);
  const ctx = { entities };
  const purge = vm.runInNewContext(between('purgeEntities = () =>', ',\n      bringToLife'), ctx);
  purge();
  purge();
  assert.equal(ctx.entities, entities);
  assert.equal(entities.length, alive.length);
  alive.forEach((entity, i) => assert.equal(entities[i], entity));
  entities.forEach(e => e.isGhost = true);
  purge();
  assert.equal(entities.length, 0);
});

test('monitoring sums and averages reset independently from event counts', () => {
  let time = 0;
  const logs = vm.runInNewContext(
    between('const logs = (() =>', ',\n      newLogs =') + '; logs',
    { util: { time: () => time } }
  );
  const timer = logs.master;
  for (const duration of [1, 3, 5]) {
    timer.set();
    time += duration;
    timer.mark();
    timer.tally();
  }
  assert.equal(timer.record(), 3);
  assert.equal(timer.record(), 0);
  assert.equal(timer.count(), 3);
  assert.equal(timer.count(), 0);
  timer.set();
  time += 5;
  timer.mark();
  assert.equal(timer.sum(), 5);
  assert.equal(timer.sum(), 0);
});

test('dense view updates keep the header and entity fields in packet order', () => {
  const assemble = vm.runInNewContext('(function (o, t, i, s, a) { const l = o.length; ' +
    between('const packet = [', 'this.sendPacket(packet);') + 'return packet; })');
  const markers = Array.from({length: 12000}, (_, id) =>
    [0, id, 0, 12, 17, -32, 4, 7, 6, 0, 10, 0, 0]);
  const gui = { body: {}, gui: () => [4, 250] };
  const camera = {x: 150, y: 220, vx: 2, vy: -1};
  for (const entities of [[], [[4, 7, 'Pilot', 12.5], [1, 3]], markers]) {
    const packet = assemble(entities, gui, 1234, camera, 600);
    assert.deepEqual(Array.from(packet),
      ['u', false, false, 1234, 150, 220, 600, 2, -1, 4, 250, entities.length].concat(entities.flat()));
  }
});

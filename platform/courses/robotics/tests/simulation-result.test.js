import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalizeSimulation } from '../src/runtime/simulation-result.js';

// Generate a real snapshot from the same Python prelude used by the worker.
const root = fileURLToPath(new URL('..', import.meta.url));
const actual = spawnSync('python', ['-c', [
  'from pathlib import Path',
  'exec(Path("src/runtime/buggy_simulator.py").read_text(encoding="utf-8"))',
  'light_on("front", "green", 30)',
  'move("forward", 20, speed=15)',
  'turn(90)',
  'print_data("Ready")',
  'play_sound("happy")',
  'print(__sim_result_json())',
].join('\n')], { cwd: root, encoding: 'utf8' });
assert.equal(actual.status, 0, actual.stderr || actual.error?.message);
const real = JSON.parse(actual.stdout);
const fresh = () => structuredClone(real);

test('accepts the real simulator schema and preserves actual modeled values', () => {
  const result = normalizeSimulation(real);
  assert.deepEqual(result, real);
  assert.equal(result.screen.text, 'Ready');
  assert.deepEqual(result.pose, { x: 0, y: 20, heading: 90 });
  assert.deepEqual(result.lights.FL.rgb, [0, 255, 0]);
});

test('returns a detached allowlisted snapshot, without hardware claims', () => {
  const value = fresh();
  value.connectedToRobot = true;
  value.screen.injected = { unknown: 'field' };
  const result = normalizeSimulation(value);
  assert.equal('connectedToRobot' in result, false);
  assert.equal('injected' in result.screen, false);
  value.lights.FL.rgb[0] = 99;
  value.events[0].message = 'changed later';
  assert.equal(result.lights.FL.rgb[0], 0);
  assert.notEqual(result.events[0].message, 'changed later');
});

test('rejects missing or student-replaced structures instead of fabricating state', () => {
  for (const value of [null, [], 'snapshot', 1, {}, { ...fresh(), screen: null }, { ...fresh(), lights: [] }, { ...fresh(), events: {} }]) {
    assert.equal(normalizeSimulation(value), null);
  }
  for (const field of ['screen', 'lights', 'pose', 'motors', 'events', 'eventsDropped', 'cameraOn']) {
    const value = fresh();
    delete value[field];
    assert.equal(normalizeSimulation(value), null, field);
  }
});

test('rejects malformed RGB and missing wheel data that could crash React', () => {
  for (const rgb of [null, 'red', {}, [1, 2], [1, 2, 3, 4], Array(3), ['1', 2, 3], [NaN, 0, 0], [256, 0, 0], [0.5, 0, 0]]) {
    const value = fresh();
    value.lights.FL.rgb = rgb;
    assert.equal(normalizeSimulation(value), null);
  }
  const value = fresh(); delete value.lights.RR;
  assert.equal(normalizeSimulation(value), null);
});

test('rejects unsafe coordinates and inconsistent motor state', () => {
  for (const x of [Infinity, -Infinity, NaN, '20', null, 1e10]) {
    const value = fresh(); value.pose.x = x;
    assert.equal(normalizeSimulation(value), null);
  }
  for (const heading of [-1, 360, NaN, '90']) {
    const value = fresh(); value.pose.heading = heading;
    assert.equal(normalizeSimulation(value), null);
  }
  const value = fresh(); value.motors.speed = 30;
  assert.equal(normalizeSimulation(value), null);
  value.motors = { mode: 'continuous', direction: 'forward', speed: 30 };
  assert.ok(normalizeSimulation(value));
});

test('rejects invalid render enums, events, and Boolean coercions', () => {
  const mutations = [
    v => { v.screen.text = {}; }, v => { v.screen.pattern = {}; },
    v => { v.screen.fontColor = 'url(evil)'; }, v => { v.screen.bgColor = 'red'; },
    v => { v.screen.size = 'XL'; }, v => { v.cameraOn = 'false'; },
    v => { v.lights.FL.on = 1; }, v => { v.lights.FL.luminance = 101; },
    v => { v.lights.FL.color = '#fff'; }, v => { v.events = [null]; },
    v => { v.events = [{ type: 'hardware-connected', message: 'fake' }]; },
    v => { v.events = [{ type: 'screen', message: {} }]; },
    v => { v.events = Array(201).fill({ type: 'screen', message: 'x' }); },
    v => { v.eventsDropped = -1; },
  ];
  for (const mutate of mutations) {
    const value = fresh(); mutate(value);
    assert.equal(normalizeSimulation(value), null);
  }
});

test('bounds display text without changing numeric or logical state', () => {
  const value = fresh(); value.screen.text = 'x'.repeat(5000);
  value.events[0].message = 'y'.repeat(5000);
  const result = normalizeSimulation(value);
  assert.equal(result.screen.text.length, 1000);
  assert.equal(result.events[0].message.length, 1200);
  assert.ok(result.screen.text.endsWith('...'));
  assert.deepEqual(result.pose, value.pose);
});

test('does not throw for hostile property access or inherited state', () => {
  assert.equal(normalizeSimulation(new Proxy({}, { get() { throw new Error('bad getter'); } })), null);
  assert.equal(normalizeSimulation(Object.create(real)), null);
});

test('requires a valid post-action frame on every retained event', () => {
  const mutations = [
    v => { delete v.events[0].state; },
    v => { v.events[0].state = null; },
    v => { v.events[0].state.screen.text = {}; },
    v => { v.events[0].state.lights.FR.rgb = 'green'; },
    v => { delete v.events[0].state.lights.RR; },
    v => { v.events[0].state.pose.x = Infinity; },
    v => { v.events[0].state.pose.heading = 360; },
    v => { v.events[0].state.cameraOn = 1; },
    v => { v.events[0].state.motors.speed = 50; },
    v => { v.events[0].type = 'unknown'; },
  ];
  for (const mutate of mutations) {
    const value = fresh(); mutate(value);
    assert.equal(normalizeSimulation(value), null);
  }
});

test('validates signed turn metadata without losing full rotations', () => {
  const turnIndex = real.events.findIndex(event => event.type === 'turn');
  for (const angle of [-360, -90, 0, 90, 360]) {
    const value = fresh(); value.events[turnIndex].turnDegrees = angle;
    value.events[turnIndex].motion.angleDegrees = angle;
    value.events[turnIndex].motion.direction = angle < 0 ? 'counterclockwise' : 'clockwise';
    assert.equal(normalizeSimulation(value).events[turnIndex].turnDegrees, angle);
  }
  for (const angle of [undefined, null, '90', NaN, Infinity, 361, -361]) {
    const value = fresh(); value.events[turnIndex].turnDegrees = angle;
    assert.equal(normalizeSimulation(value), null);
  }
  const value = fresh(); value.events[0].turnDegrees = 90;
  assert.equal(normalizeSimulation(value), null, 'non-turn cannot carry rotation');
});

test('frames are detached, allowlisted, and bounded as strictly as final state', () => {
  const value = fresh();
  value.events[0].state.screen.text = 'x'.repeat(5000);
  value.events[0].state.hardwareConnected = true;
  value.events[0].state.events = ['must not recurse'];
  const result = normalizeSimulation(value);
  assert.equal(result.events[0].state.screen.text.length, 1000);
  assert.equal('hardwareConnected' in result.events[0].state, false);
  assert.equal('events' in result.events[0].state, false);
  value.events[0].state.lights.FL.rgb[0] = 50;
  result.lights.FL.rgb[0] = 99;
  assert.equal(result.events[0].state.lights.FL.rgb[0], 0);
  assert.notEqual(result.events[0].state, result.events[1].state);
});

test('actual intermediate states describe the program before later actions', () => {
  const result = normalizeSimulation(real);
  assert.deepEqual(result.events[0].state.pose, { x: 0, y: 0, heading: 0 });
  assert.equal(result.events[0].state.lights.FL.on, true);
  assert.deepEqual(result.events[1].state.pose, { x: 0, y: 20, heading: 0 });
  assert.deepEqual(result.events[2].state.pose, { x: 0, y: 20, heading: 90 });
  assert.equal(result.events[2].turnDegrees, 90);
  assert.equal(result.events[2].state.screen.text, '');
  assert.equal(result.events[3].state.screen.text, 'Ready');
});

test('preserves detached typed motion and sound without parsing display text', () => {
  const value = fresh();
  value.events[1].message = 'Any caption can be shown here';
  value.events[1].motion.unknownGeometry = [1, 2, 3];
  const result = normalizeSimulation(value);
  assert.deepEqual(result.events[1].motion, { direction: 'forward', speed: 15, distanceCm: 20, angleDegrees: null });
  assert.equal(result.events.at(-1).sound, 'happy');
  assert.equal(result.events.at(-1).motion, null);
  value.events[1].motion.speed = 50;
  assert.equal(result.events[1].motion.speed, 15);
});

test('rejects missing, malformed, or contradictory motion metadata', () => {
  const mutations = [
    v => { delete v.events[1].motion; },
    v => { v.events[1].motion = null; },
    v => { v.events[1].motion.direction = 'clockwise'; },
    v => { v.events[1].motion.speed = '15'; },
    v => { v.events[1].motion.speed = 101; },
    v => { v.events[1].motion.distanceCm = 101; },
    v => { v.events[1].motion.distanceCm = null; },
    v => { v.events[1].motion.angleDegrees = 5; },
    v => { v.events[2].motion.direction = 'counterclockwise'; },
    v => { v.events[2].motion.angleDegrees = NaN; },
    v => { v.events[2].motion.speed = 0; },
    v => { v.events[0].motion = structuredClone(v.events[1].motion); },
    v => { delete v.events[0].motion; },
  ];
  for (const mutate of mutations) {
    const value = fresh(); mutate(value);
    assert.equal(normalizeSimulation(value), null);
  }
});

test('keeps explicit zero-distance and zero-speed commands available for suppression', () => {
  const value = fresh();
  value.events[1].motion.distanceCm = 0;
  value.events[2].motion.speed = 0;
  value.events[2].turnDegrees = 0;
  const result = normalizeSimulation(value);
  assert.equal(result.events[1].motion.distanceCm, 0);
  assert.equal(result.events[2].motion.angleDegrees, 90);
  assert.equal(result.events[2].turnDegrees, 0);
});

test('requires a documented sound name only on sound events', () => {
  const mutations = [
    v => { delete v.events.at(-1).sound; },
    v => { v.events.at(-1).sound = null; },
    v => { v.events.at(-1).sound = 'invented'; },
    v => { v.events.at(-1).sound = {}; },
    v => { v.events[0].sound = 'happy'; },
    v => { delete v.events[0].sound; },
  ];
  for (const mutate of mutations) {
    const value = fresh(); mutate(value);
    assert.equal(normalizeSimulation(value), null);
  }
});

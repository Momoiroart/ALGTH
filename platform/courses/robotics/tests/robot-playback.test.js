import test from 'node:test';
import assert from 'node:assert/strict';
import { intervalMotion, wheelReplay, WHEEL_NAMES } from '../src/runtime/robot-playback.js';

const stopped = { mode: 'stopped', direction: null, speed: 0 };
const finite = (direction, speed = 50, distanceCm = 20) => ({ type: 'move', motion: { direction, speed, distanceCm, angleDegrees: null }, state: { motors: stopped } });
const turn = (angleDegrees, speed = 50) => ({ type: 'turn', motion: { direction: angleDegrees < 0 ? 'counterclockwise' : 'clockwise', speed, distanceCm: null, angleDegrees }, state: { motors: stopped } });
const continuous = (direction, speed) => ({ type: 'motor', motion: { direction, speed, distanceCm: null, angleDegrees: null }, state: { motors: { mode: 'continuous', direction, speed } } });

test('eight translation intents cover all four wheels with opposite travel symmetry', () => {
  assert.deepEqual(WHEEL_NAMES, ['FL', 'FR', 'RL', 'RR']);
  const expectations = {
    forward: [1, 1, 1, 1], backward: [-1, -1, -1, -1],
    left: [-1, 1, 1, -1], right: [1, -1, -1, 1],
    FL: [0, 1, 1, 0], FR: [1, 0, 0, 1], RL: [-1, 0, 0, -1], RR: [0, -1, -1, 0],
  };
  for (const [direction, signs] of Object.entries(expectations)) {
    const result = wheelReplay([finite(direction)], 0.5);
    assert.deepEqual(result.signs, signs, direction);
    result.phases.forEach((phase, i) => assert.equal(Math.sign(phase) || 0, signs[i], `${direction} ${WHEEL_NAMES[i]}`));
  }
  for (const [a, b] of [['forward', 'backward'], ['left', 'right'], ['FL', 'RR'], ['FR', 'RL']]) {
    const first = wheelReplay([finite(a)], 0.5).phases;
    const opposite = wheelReplay([finite(b)], 0.5).phases;
    first.forEach((phase, i) => assert.equal(phase + opposite[i], 0));
  }
});

test('turn intent counter-rotates left and right wheel groups', () => {
  const clockwise = wheelReplay([turn(360)], 0.5);
  const counterclockwise = wheelReplay([turn(-360)], 0.5);
  assert.deepEqual(clockwise.signs, [1, -1, 1, -1]);
  clockwise.phases.forEach((phase, i) => assert.equal(phase + counterclockwise.phases[i], 0));
});

test('zero speed, distance, or angle does not spin wheels', () => {
  for (const event of [finite('forward', 0), finite('right', 50, 0), turn(0), turn(90, 0)]) {
    const replay = wheelReplay([event], 0.5);
    assert.deepEqual(replay.phases, [0, 0, 0, 0]);
    assert.equal(replay.speed, 0);
  }
});

test('continuous intent remains through input and output events, then stops', () => {
  const first = continuous('left', 30);
  const events = [first,
    { type: 'input', motion: null, state: { motors: { ...first.state.motors } } },
    { type: 'screen', motion: null, state: { motors: { ...first.state.motors } } },
    { type: 'motor', motion: null, state: { motors: stopped } },
    { type: 'screen', motion: null, state: { motors: stopped } },
  ];
  assert.equal(intervalMotion(events, 1).direction, 'left');
  assert.equal(intervalMotion(events, 2).speed, 30);
  assert.equal(intervalMotion(events, 3).speed, 0);
  assert.equal(intervalMotion(events, 4).speed, 0);
  assert.deepEqual(wheelReplay(events, 3).phases, wheelReplay(events, 4.5).phases);
});

test('finite actions do not leak wheel intent into later screen events', () => {
  const events = [finite('forward'), { type: 'screen', motion: null, state: { motors: stopped } }];
  assert.equal(intervalMotion(events, 1).speed, 0);
  assert.deepEqual(wheelReplay(events, 1).phases, wheelReplay(events, 1.8).phases);
});

test('a fixed playback position stays still and replay scrubbing is deterministic', () => {
  const events = [finite('forward'), turn(90), finite('right')];
  const paused = wheelReplay(events, 1.4);
  wheelReplay(events, 2.9);
  assert.deepEqual(wheelReplay(events, 1.4), paused);
  assert.deepEqual(wheelReplay(events, 0).phases, [0, 0, 0, 0]);
  assert.equal(wheelReplay(events, events.length).speed, 0);
});

test('reduced motion removes within-step wheel rotation while retaining completed steps', () => {
  const events = [finite('forward'), turn(90)];
  assert.deepEqual(wheelReplay(events, 0.8, true).phases, [0, 0, 0, 0]);
  assert.deepEqual(wheelReplay(events, 1.8, true).phases, wheelReplay(events, 1, true).phases);
  assert.notDeepEqual(wheelReplay(events, 1.8).phases, wheelReplay(events, 1).phases);
});

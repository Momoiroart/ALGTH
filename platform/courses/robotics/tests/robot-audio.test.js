import test from 'node:test';
import assert from 'node:assert/strict';
import { createRobotAudio, SOUND_PRESETS } from '../src/runtime/robot-audio.js';

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

// Model Web Audio's observable boundary, including asynchronous resume/close.
function audioHarness(initialState = 'running', loadRecording = async () => { throw new Error('Recording unavailable'); }) {
  const oscillators = [], buffers = [], gains = [], resumes = [];
  let contexts = 0, closes = 0;
  const parameter = () => ({ value: 0, setValueAtTime(value) { this.value = value; }, linearRampToValueAtTime(value) { this.value = value; }, exponentialRampToValueAtTime(value) { this.value = value; }, setTargetAtTime(value) { this.value = value; } });
  const context = {
    state: initialState, currentTime: 12, destination: {},
    createGain() { const node = { gain: parameter(), connect() {}, disconnect() { this.disconnected = true; } }; gains.push(node); return node; },
    createOscillator() { const node = { frequency: parameter(), starts: [], stops: [], connect() {}, disconnect() { this.disconnected = true; }, start(time) { this.starts.push(time); }, stop(time) { this.stops.push(time); } }; oscillators.push(node); return node; },
    createBufferSource() { const node = { playbackRate: parameter(), starts: [], stops: [], connect() {}, disconnect() { this.disconnected = true; }, start(time) { this.starts.push(time); }, stop(time) { this.stops.push(time); } }; buffers.push(node); return node; },
    resume() { const pending = deferred(); resumes.push(pending); return pending.promise.then(() => { context.state = 'running'; }); },
    close() { closes++; return new Promise(() => {}); },
  };
  const audio = createRobotAudio(() => { contexts++; return context; }, loadRecording);
  return { audio, context, oscillators, buffers, gains, resumes, get contexts() { return contexts; }, get closes() { return closes; } };
}

test('does not allocate a context or start sources before explicit unlock', async () => {
  const h = audioHarness();
  h.audio.volume(0.6); h.audio.motor(30); await h.audio.play('happy');
  assert.equal(h.contexts, 0);
  assert.equal(h.oscillators.length, 0);
  await h.audio.unlock();
  assert.equal(h.contexts, 1);
  assert.equal(h.oscillators.length, 0);
});

test('all fourteen documented presets schedule finite original tones and preserve pauses', async () => {
  assert.equal(Object.keys(SOUND_PRESETS).length, 14);
  for (const name of Object.keys(SOUND_PRESETS)) {
    const h = audioHarness(); await h.audio.unlock(); await h.audio.play(name);
    assert.ok(h.oscillators.length > 0, name);
    for (const node of h.oscillators) {
      assert.ok(node.frequency.value > 0);
      assert.equal(node.starts.length, 1); assert.equal(node.stops.length, 1);
      assert.ok(node.stops[0] > node.starts[0]);
    }
    assert.ok(h.oscillators.at(-1).stops[0] < h.context.currentTime + 1, name);
  }
  const h = audioHarness(); await h.audio.unlock(); await h.audio.play('error');
  assert.equal(h.oscillators.length, 3);
  assert.ok(h.oscillators[1].starts[0] - h.oscillators[0].starts[0] > 0.1);
});

test('stop cancels a queued play even when context resume resolves later', async () => {
  const h = audioHarness(); await h.audio.unlock(); h.context.state = 'suspended';
  const pending = h.audio.play('happy');
  assert.equal(h.resumes.length, 1);
  h.audio.stop(); h.resumes[0].resolve(); await pending;
  assert.equal(h.oscillators.length, 0);
});

test('new play supersedes an older queued resume', async () => {
  const h = audioHarness(); await h.audio.unlock(); h.context.state = 'suspended';
  const old = h.audio.play('happy'), next = h.audio.play('du');
  h.resumes[0].resolve(); await old;
  assert.equal(h.oscillators.length, 0);
  h.resumes[1].resolve(); await next;
  assert.equal(h.oscillators.length, 1);
});

test('stop disconnects scheduled tones and motor, and motor updates reuse one source', async () => {
  const h = audioHarness(); await h.audio.unlock();
  h.audio.motor(20); const motor = h.oscillators[0], lowFrequency = motor.frequency.value;
  h.audio.motor(70);
  assert.equal(h.oscillators.length, 1); assert.ok(motor.frequency.value > lowFrequency);
  await h.audio.play('du');
  h.audio.stop();
  for (const node of h.oscillators) { assert.ok(node.disconnected); assert.ok(node.stops.length); }
  h.audio.motor(0); assert.equal(h.oscillators.length, 2);
});

test('volume clamps to the public range once unlocked', async () => {
  const h = audioHarness(); await h.audio.unlock();
  h.audio.volume(2); assert.equal(h.gains[0].gain.value, 1);
  h.audio.volume(-1); assert.equal(h.gains[0].gain.value, 0);
  h.audio.volume(0.4); assert.equal(h.gains[0].gain.value, 0.4);
});

test('unknown and inherited preset names are harmless, without oscillator creation', async () => {
  const h = audioHarness(); await h.audio.unlock();
  for (const name of ['not-a-preset', 'toString', 'constructor', '__proto__', null]) await h.audio.play(name);
  assert.equal(h.oscillators.length, 0);
});

test('dispose is terminal even before asynchronous close finishes', async () => {
  const h = audioHarness(); await h.audio.unlock(); h.audio.motor(20);
  h.audio.dispose(); const count = h.oscillators.length;
  h.audio.motor(50); await h.audio.play('happy');
  assert.equal(h.oscillators.length, count);
  await assert.rejects(h.audio.unlock(), /closed/);
  assert.equal(h.closes, 1);
});

test('dispose cancels a queued resume and does not create a fresh context', async () => {
  const h = audioHarness(); await h.audio.unlock(); h.context.state = 'suspended';
  const pending = h.audio.play('happy'); h.audio.dispose(); h.resumes[0].resolve(); await pending;
  assert.equal(h.oscillators.length, 0); assert.equal(h.contexts, 1);
});


test('recorded motor loops a real decoded buffer and changes pitch without restarting', async () => {
  const buffer = { duration: 46.56 }; let loads = 0;
  const h = audioHarness('running', async () => { loads++; return buffer; });
  assert.equal(loads, 0);
  await h.audio.unlock(); await h.audio.unlock(); assert.equal(loads, 1); assert.equal(h.audio.motorSource(), 'recording');
  h.audio.motor(20); const source = h.buffers[0], low = source.playbackRate.value;
  assert.equal(source.buffer, buffer); assert.equal(source.loop, true);
  h.audio.motor(80); assert.ok(source.playbackRate.value > low);
  assert.equal(h.buffers.length, 1); assert.equal(h.oscillators.length, 0);
  h.audio.motor(0); assert.equal(source.stops.length, 1); assert.ok(source.disconnected);
  h.audio.motor(40); assert.equal(h.buffers.length, 2);
  h.audio.dispose(); assert.ok(h.buffers[1].disconnected);
});

test('late recording load never starts sound after stop or disposal', async () => {
  const pending = deferred(); const h = audioHarness('running', () => pending.promise);
  const unlock = h.audio.unlock(); h.audio.stop(); h.audio.dispose();
  pending.resolve({ duration: 46.56 }); await unlock;
  h.audio.motor(50); assert.equal(h.buffers.length, 0); assert.equal(h.oscillators.length, 0);
});

test('failed recording loading preserves the quiet synthetic fallback', async () => {
  const h = audioHarness(); await h.audio.unlock(); h.audio.motor(50);
  assert.equal(h.buffers.length, 0); assert.equal(h.oscillators.length, 1); assert.equal(h.audio.motorSource(), 'synthetic');
  h.audio.stop(); assert.ok(h.oscillators[0].disconnected);
});

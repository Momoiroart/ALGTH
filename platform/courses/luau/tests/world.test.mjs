import test from 'node:test';
import assert from 'node:assert/strict';
import { canWalk } from '../src/lib/world.ts';
test('walking stays on islands and connected paths; garden paths require the upgrade',()=>{
  assert.ok(canWalk(-9,0,[]));assert.ok(canWalk(0,0,[]));assert.ok(canWalk(9,0,[]));
  assert.equal(canWalk(0,5,[]),false);assert.equal(canWalk(0,-8,[]),false);
  assert.ok(canWalk(0,-8,['garden']));assert.ok(canWalk(0,-4,['garden']));
  assert.equal(canWalk(20,-8,['garden']),false);assert.equal(canWalk(NaN,0,[]),false);
});

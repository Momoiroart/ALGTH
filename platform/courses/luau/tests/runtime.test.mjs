import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';

// Match the browser lifecycle: every run owns a worker and its WASM instance.
function executeCode(source, initial, practice) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./runtime-worker.mjs', import.meta.url), { workerData: { source, initial, practice } });
    const timeout = setTimeout(() => { worker.terminate(); reject(new Error('Execution exceeded 5 seconds')); }, 5000);
    worker.once('message', result => { clearTimeout(timeout); worker.terminate(); resolve(result); });
    worker.once('error', error => { clearTimeout(timeout); worker.terminate(); reject(error); });
  });
}

const initial = {
  Platform: { Transparency: .68, CanCollide: false, Color: '#a7df70' },
  Platform2: { Transparency: .68, CanCollide: false, Color: '#a7df70' },
  Gate: { Transparency: 0, CanCollide: true, Color: '#edb76f' },
};
test('real Luau functions can repair different objects and open a gate', async () => {
  const result = await executeCode(`local function repair(part)
    part.Transparency = 0
    part.CanCollide = true
  end
  for _, part in ipairs(workspace.Bridge:GetChildren()) do repair(part) end
  workspace.Gate.Transparency = 1
  workspace.Gate.CanCollide = false
  print("Done")`, initial);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.scene.Platform.Transparency, 0);
  assert.equal(result.scene.Platform2.CanCollide, true);
  assert.equal(result.scene.Gate.CanCollide, false);
  assert.deepEqual(result.output, ['Done']);
  assert.equal(initial.Platform.Transparency, .68);
});
test('changing a copied number does not mutate a property', async () => {
  const result = await executeCode('local fade = workspace.Bridge.Platform.Transparency\nfade = 0.25', initial);
  assert.equal(result.scene.Platform.Transparency, .68);
  assert.equal(result.concepts.variable, false);
});
test('variable names and arithmetic are not tied to one reference answer', async () => {
  const result = await executeCode('local bridge = workspace:WaitForChild("Bridge")\nlocal value = 1 / 4\nbridge.Platform.Transparency = value', initial);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.scene.Platform.Transparency, .25);
  assert.equal(result.concepts.variable, true);
});
test('misspelled objects produce actionable errors without changing the scene', async () => {
  const result = await executeCode('workspace.Bridge.Platfrom.Transparency = 0', initial);
  assert.equal(result.ok, false);
  assert.match(result.error, /Platfrom.*Bridge/);
  assert.deepEqual(result.scene, initial);
});
test('invalid property values and unsupported properties fail', async () => {
  for (const line of ['p.CanCollide = "true"', 'p.Transparency = 2', 'p.Transparency = 0/0', 'p.Size = 20']) {
    const result = await executeCode(`local p = workspace.Bridge.Platform\n${line}`, initial);
    assert.equal(result.ok, false, line);
  }
});
test('runs start fresh, syntax failures do not earn completion, comments do not prove concepts', async () => {
  await executeCode('workspace.Bridge.Platform.Transparency = 0', initial);
  const result = await executeCode('-- local x = 0\n-- p.Transparency = x\n-- function repair()\nlocal x =', initial);
  assert.equal(result.ok, false);
  assert.deepEqual(result.scene, initial);
  assert.deepEqual(result.concepts, { variable: false, function: false });
});
test('Color3 and print work within the supported scene API', async () => {
  const result = await executeCode('workspace.Gate.Color = Color3.fromRGB(255, 120, 0)\nprint("gate", workspace.Gate.CanCollide)', initial);
  assert.equal(result.ok, true, result.error);
  assert.equal(result.scene.Gate.Color, '#ff7800');
  assert.deepEqual(result.output, ['gate  true']);
});

// "Watch it build" highlights the line behind each change: the learner's line, never one of the scene's own.
const where = result => result.changes.map(({ object, property, line }) => `${object}.${property}@${line}`);
test('each change keeps the line of the learner code that made it', async () => {
  const result = await executeCode(`local bridge = workspace.Bridge
bridge.Platform.Transparency = 0
local function repair(part)
  part.CanCollide = true
end
repair(bridge.Platform2)
for _, part in ipairs(bridge:GetChildren()) do
  part.Color = Color3.fromRGB(255, 120, 0)
end
workspace.Gate.Transparency = 1`, initial);
  assert.equal(result.ok, true, result.error);
  // GetChildren comes from a table, so the loop's order is the runtime's; each part's change is on line 8 either way.
  assert.deepEqual(where(result).slice(0, 2), ['Platform.Transparency@2', 'Platform2.CanCollide@4']);
  assert.deepEqual(where(result).slice(2, 4).sort(), ['Platform.Color@8', 'Platform2.Color@8']);
  assert.deepEqual(where(result).slice(4), ['Gate.Transparency@10']);
});
test('a learner callback the simulation calls keeps its line; a failed run keeps the lines it reached', async () => {
  const touched = await executeCode('workspace.Bridge.Platform.Touched:Connect(function()\n  workspace.Gate.CanCollide = false\nend)', initial);
  assert.equal(touched.ok, true, touched.error);
  assert.deepEqual(where(touched), ['Gate.CanCollide@2']);
  const failed = await executeCode('workspace.Gate.Transparency = 1\nworkspace.Gate.Size = 2', initial);
  assert.equal(failed.ok, false);
  assert.deepEqual(where(failed), ['Gate.Transparency@1']);
});
test('a change made by the scene services keeps no line', async () => {
  const { services } = await import('../src/runtime/services.mjs');
  const practice = `${services}\nfunction serviceRepair(part)\n  part.Transparency = 0\nend\n`;
  // The learner's code is longer than the services, so a service's line would fit in it: only the chunk check keeps it out.
  const padding = '-- a longer script\n'.repeat(practice.split('\n').length);
  const result = await executeCode(`workspace.Gate.CanCollide = false\n${padding}serviceRepair(workspace.Bridge.Platform)`, initial, practice);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(result.changes, [{ object: 'Gate', property: 'CanCollide', value: false, line: 1 }, { object: 'Platform', property: 'Transparency', value: 0 }]);
  assert.equal(Object.hasOwn(result.changes[1], 'line'), false);
});
test('a line the learner reports by hand is kept only inside the code', async () => {
  const result = await executeCode('__report("Gate", "CanCollide", false, 99)\n__report("Gate", "Transparency", 1, 1.5)\n__report("Gate", "Transparency", 0, 2)', initial);
  assert.equal(result.ok, true, result.error);
  assert.deepEqual(where(result), ['Gate.CanCollide@undefined', 'Gate.Transparency@undefined', 'Gate.Transparency@2']);
});

// Every published lesson must have a runnable reference solution and a failing starter.
const { lessons } = await import('../src/lessons.ts');
for (const lesson of lessons) {
  test(`curriculum: ${lesson.id}`, async () => {
    const solution = await executeCode(lesson.solution,lesson.initial);
    assert.equal(solution.ok,true,solution.error);
    assert.ok(lesson.checks.every(check=>check.test(solution)),`${lesson.id}: solution did not satisfy its checks`);
    const lines=lesson.solution.split('\n');
    assert.ok(solution.changes.every(change=>/\.(Transparency|CanCollide|Color)\s*=/.test(lines[change.line-1]??'')),`${lesson.id}: a change without its assigning line`);
    const starter = await executeCode(lesson.starter,lesson.initial);
    assert.ok(!starter.ok || !lesson.checks.every(check=>check.test(starter)),`${lesson.id}: starter already passes`);
    assert.ok(lesson.docs.every(copy=>copy.en.length>10 && copy.th.length>10));
  });
}

test('DataStore fixture preserves same-run writes, separates keys and resets across runs',async()=>{
  const source=`local store=game:GetService("DataStoreService"):GetDataStore("PracticeCoins")
    assert(store:GetAsync("101")==25)
    assert(store:GetAsync("new")==nil)
    store:SetAsync("101",50)
    assert(store:GetAsync("101")==50)
    store:UpdateAsync("new",function(old) return (old or 0)+5 end)
    assert(store:GetAsync("new")==5)
    store:UpdateAsync("101",function() return nil end)
    assert(store:GetAsync("101")==50)
    local ok=pcall(function() store:SetAsync("bad","text") end)
    assert(not ok)`;
  for(let i=0;i<2;i++){const result=await executeCode(source,initial);assert.equal(result.ok,true,result.error);}
});

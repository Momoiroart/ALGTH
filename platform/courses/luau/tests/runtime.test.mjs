import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker } from 'node:worker_threads';

// Match the browser lifecycle: every run owns a worker and its WASM instance.
function executeCode(source, initial) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./runtime-worker.mjs', import.meta.url), { workerData: { source, initial } });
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

// Every published lesson must have a runnable reference solution and a failing starter.
const { lessons } = await import('../src/lessons.ts');
for (const lesson of lessons) {
  test(`curriculum: ${lesson.id}`, async () => {
    const solution = await executeCode(lesson.solution,lesson.initial);
    assert.equal(solution.ok,true,solution.error);
    assert.ok(lesson.checks.every(check=>check.test(solution)),`${lesson.id}: solution did not satisfy its checks`);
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

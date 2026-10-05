import { services } from './services.mjs';
import { LuauState } from './luau.mjs';

// The language is real Luau. This deliberately small object model is not Roblox Engine.
export function conceptEvidence(source) {
  const clean = source.replace(/--\[(=*)\[[\s\S]*?\]\1\]/g, '').replace(/--[^\n]*/g, '')
    .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, '""');
  const locals = [...clean.matchAll(/\blocal\s+(?!function\b)([A-Za-z_]\w*)\s*=/g)].map(m => m[1]);
  return {
    variable: locals.some(name => new RegExp(`\\.\\w+\\s*=\\s*${name}\\b`).test(clean)),
    function: /\bfunction\s*(?:[A-Za-z_]\w*\s*)?\(/.test(clean),
  };
}

function bootstrap(initial) {
  const specs = Object.entries(initial).map(([name, p]) => `${name} = makePart("${name}", ${p.Transparency}, ${p.CanCollide}, "${p.Color}")`).join(',\n');
  // The learner's line behind each change: the frame that assigned (level 2 from __newindex), and only when that frame is
  // the learner's own chunk. A change made inside Scene or PracticeServices keeps no line. Without debug.info, no lines.
  return `
local report = __report
local log = __log
local info = type(debug) == "table" and debug.info or nil
local function makePart(name, transparency, collide, color)
  local values = { Name = name, Transparency = transparency, CanCollide = collide, Color = color }
  return setmetatable({}, {
    __index = function(_, key)
      if key == "Touched" then return __touchSignal end
      if values[key] == nil then error(tostring(key) .. " is not a supported property of " .. name, 2) end
      return values[key]
    end,
    __newindex = function(_, key, value)
      if key == "Transparency" then
        if type(value) ~= "number" or value ~= value or value < 0 or value > 1 then
          error("Transparency needs a number between 0 and 1", 2)
        end
      elseif key == "CanCollide" then
        if type(value) ~= "boolean" then error("CanCollide needs true or false, without quotes", 2) end
      elseif key == "Color" then
        if type(value) ~= "string" or not string.match(value, "^#%x%x%x%x%x%x$") then error("Use Color3.fromRGB(r, g, b) for Color", 2) end
      else
        error(tostring(key) .. " cannot be changed in this lesson", 2)
      end
      values[key] = value
      local where, line
      if info then where, line = info(2, "sl") end
      report(name, key, value, where == '[string "YourCode"]' and line or nil)
    end,
    __metatable = "Lesson part"
  })
end
local objects = { ${specs} }
local function folder(name, children)
  return setmetatable({}, {
    __index = function(_, key)
      if children[key] then return children[key] end
      if key == "Name" then return name end
      if key == "FindFirstChild" then return function(_, child) return children[child] end end
      if key == "WaitForChild" then return function(_, child)
        if not children[child] then error("Cannot find " .. tostring(child) .. " inside " .. name .. ". Check Explorer.", 2) end
        return children[child]
      end end
      if key == "GetChildren" then return function()
        local result = {}
        for _, child in pairs(children) do table.insert(result, child) end
        return result
      end end
      error("Cannot find " .. tostring(key) .. " inside " .. name .. ". Check Explorer.", 2)
    end,
    __newindex = function() error("The scene hierarchy is fixed for this lesson", 2) end,
    __metatable = "Lesson folder"
  })
end
workspace = folder("Workspace", {
  Bridge = folder("Bridge", { Platform = objects.Platform, Platform2 = objects.Platform2 }),
  Gate = objects.Gate
})
game = folder("game", { Workspace = workspace })
Color3 = { fromRGB = function(r, g, b)
  for _, value in ipairs({ r, g, b }) do
    if type(value) ~= "number" or value ~= value or value < 0 or value > 255 then error("Color channels must be between 0 and 255", 2) end
  end
  return string.format("#%02x%02x%02x", math.floor(r), math.floor(g), math.floor(b))
end }
print = function(...)
  local values = {}
  for i = 1, select("#", ...) do values[i] = tostring(select(i, ...)) end
  log(table.concat(values, "  "))
end
`;
}

// practice: the PracticeServices chunk; tests pass their own to prove a service's change keeps no line.
export async function executeCode(source, initial, practice = services) {
  const scene = structuredClone(initial);
  const changes = [];
  const lines = source.split('\n').length;
  const output = [];
  const concepts = conceptEvidence(source);
  const metrics = {};
  let state;
  try {
    if (source.length > 20000) throw new Error('Keep your lesson script under 20,000 characters.');
    state = await LuauState.createAsync({
      __metric: (key, value) => { if (typeof value === "number" && Number.isFinite(value)) metrics[key] = value; },
      __report: (object, property, value, line) => {
        if (changes.length >= 200) throw new Error('Too many changes. Try a shorter loop.');
        if (!Object.hasOwn(scene, object) || !['Transparency', 'CanCollide', 'Color'].includes(property)) throw new Error('Unknown scene object or property.');
        scene[object][property] = value;
        changes.push(Number.isInteger(line) && line >= 1 && line <= lines ? { object, property, value, line } : { object, property, value });
      },
      __log: value => { if (output.length < 50) output.push(String(value).slice(0, 500)); },
    });
    await state.loadstring(bootstrap(initial), 'Scene', true)();
    await state.loadstring(practice, 'PracticeServices', true)();
    await state.loadstring(source, 'YourCode', true)();
    await state.loadstring('__finishSimulation()', 'PracticeScenario', true)();
    return { ok: true, scene, changes, output, error: null, concepts, metrics };
  } catch (error) {
    return { ok: false, scene, changes, output, error: String(error?.message ?? error), concepts };
  } finally {
    state?.destroy();
  }
}

// Small deterministic teaching fixtures. No network or real Roblox persistence.
export const services = `
local listeners = {}
local root = { Name = "HumanoidRootPart", Position = { X = -9, Y = 3, Z = 0 } }
local humanoid = { Name = "Humanoid", Health = 100 }
function humanoid:TakeDamage(amount) self.Health = math.max(0, self.Health - amount) end
local character = { Humanoid = humanoid, HumanoidRootPart = root }
function character:FindFirstChild(name) return self[name] end
root.Parent = character
local player = { Name = "PracticePlayer", UserId = 101, Character = character, leaderstats = { Coins = { Value = 0 } } }
local players = { GetPlayers = function() return { player } end }
local saved = 0
local dataStores = {}
local function checkKey(key)
  if type(key) ~= "string" or #key == 0 or #key > 50 then error("Use a string key of 1 to 50 characters") end
end
local function checkValue(value)
  if type(value) ~= "number" or value ~= value or math.abs(value) == math.huge then error("Save a finite number in this practice store") end
end
local stores = { GetDataStore = function(_, name)
  if type(name) ~= "string" then error("Use a store name") end
  if not dataStores[name] then
    local values = { ["101"] = 25 }
    dataStores[name] = {
      GetAsync = function(_, key) checkKey(key); return values[key] end,
      SetAsync = function(_, key, value) checkKey(key); checkValue(value); values[key] = value; saved = value end,
      UpdateAsync = function(_, key, callback)
        checkKey(key)
        local value = callback(values[key])
        if value == nil then return nil end
        checkValue(value); values[key] = value; saved = value; return value
      end
    }
  end
  return dataStores[name]
end }
local modules = {}
script = { Parent = { RewardModule = "RewardModule", BridgeTools = "BridgeTools" } }
lab = { module = function(name, loader) modules[name] = { loader = loader } end }
require = function(name)
  local mod = modules[name]
  if not mod then error("Register this practice ModuleScript with lab.module first") end
  if not mod.loaded then mod.value = mod.loader(); mod.loaded = true end
  return mod.value
end
Vector3 = { new = function(x,y,z) return { X = x, Y = y, Z = z } end }
local getService = function(_, name)
  if name == "Players" then return players end
  if name == "DataStoreService" then return stores end
  error("This practice scene does not simulate " .. tostring(name))
end
game = { Workspace = workspace, GetService = getService }
__touchSignal = { Connect = function(_, callback) table.insert(listeners, callback); return { Disconnect = function() end } end }
__finishSimulation = function()
  for _, callback in ipairs(listeners) do callback(root) end
  __metric("health", humanoid.Health)
  __metric("x", root.Position.X)
  __metric("coins", player.leaderstats.Coins.Value)
  __metric("saved", saved)
end
`;

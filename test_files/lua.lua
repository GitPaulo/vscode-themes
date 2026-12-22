#!/usr/bin/env lua
--[[ Tracks a small
inventory. ]]
-- @param name documented with LDoc
--[==[ Levels let comments contain ]] ]==]

--- Documentation comments describe types.
---@class Item: Base
---@field name string The name
---@alias Level "low" | "high"
---@generic T: table
---@param items T[] The items
---@async
---@return integer total, string? message
local M <const>, handle <close> = {}, nil

-- Literals: every number and string form.
local numbers = { 42, 3.14, 6.02e+23, 1e-9, .5, 0xFF, 0x1.8p-2, 0XA }
local strings = { "tab\t quote\" \065 \x41 \u{1F600} \z
  joined", 'single \' \n', [[raw \n string]], [==[
nested ]] string]==] }
local values = { nil, true, false, key = "value", ["quoted key"] = 1, [10] = 2; "last" }

Shelf = setmetatable({}, { __index = M, __call = function(self, ...) return self:new(...) end })

function Shelf.new(class, name, ...)
  local rest, count = { ... }, select("#", ...)
  return setmetatable({ name = name, items = rest, count = count }, { __index = class })
end

function Shelf:total(scale)
  local sum = 0
  for index, item in ipairs(self.items) do sum = sum + item * (scale or 1) end
  return sum, #self.items
end

local function classify(value)
  if type(value) == "number" and value >= 0 or value == nil then
    return "number"
  elseif not value or value ~= value then
    return "nothing"
  else
    error(("Unknown: %s %5.2f"):format(tostring(value), 1.5), 2)
  end
end

for i = 10, 1, -2 do
  if i % 2 == 0 then goto continue end
  if i < 5 then break end
  ::continue::
end

local bits = (6 & 3) | (8 ~ ~1) << 2 >> 1
local result = -bits ^ 2 * 3 / 4 // 5 + 6 - 7 .. "text" .. #strings
while bits > 0 do bits = bits - 1 end
repeat local done = bits <= 0 until done

local producer = coroutine.wrap(function() coroutine.yield(1) end)
local ok, message = pcall(classify, {})
print(ok, message, producer(), math.max(1, math.huge), string.rep("-", 3), table.concat({ 1, 2 }, ","))
io.write(os.date("%Y"), utf8.char(72), _VERSION, _G.name or "", "\n")
print "call without parentheses"
require("string"); assert(load("return 1"))(); collectgarbage()

return M

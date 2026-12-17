-- Line-synced lyrics for Lua 5.1+. Times are integer milliseconds.
local M = {}

local function timestamp(tag)
  local minutes, seconds, fraction = tag:match("^(%d+):([0-5]%d)[%.:](%d+)$")
  if not minutes then
    minutes, seconds = tag:match("^(%d+):([0-5]%d)$")
    fraction = ""
  end
  if not minutes or #minutes > 6 or #fraction > 3 then return nil end
  return tonumber(minutes) * 60000 + tonumber(seconds) * 1000
    + tonumber((fraction .. "000"):sub(1, 3))
end

--- Parse an LRC string into an ordered array of { start_ms, text } records.
-- Repeated timestamps create separate records. Positive shift_ms delays playback.
function M.parse(source, shift_ms)
  assert(type(source) == "string", "expected LRC text")
  local shift = shift_ms or 0
  assert(type(shift) == "number" and shift % 1 == 0, "shift must be whole milliseconds")
  source = source:gsub("^\239\187\191", "")
  local offset = source:lower():match("%[offset:([%+%-]?%d+)%]")
  shift = shift + (tonumber(offset) or 0)
  local cues = {}
  for line in source:gmatch("[^\r\n]+") do
    local rest = line:match("^%s*(.-)%s*$")
    local times = {}
    while true do
      local tag, after = rest:match("^%[([^%]]+)%]%s*()")
      local ms = tag and timestamp(tag)
      if not ms then break end
      times[#times + 1] = math.max(0, ms + shift)
      rest = rest:sub(after)
    end
    if rest ~= "" then
      for _, start in ipairs(times) do
        cues[#cues + 1] = {start_ms = start, text = rest, order = #cues + 1}
      end
    end
  end
  table.sort(cues, function(a, b)
    if a.start_ms == b.start_ms then return a.order < b.order end
    return a.start_ms < b.start_ms
  end)
  for _, cue in ipairs(cues) do cue.order = nil end
  return cues
end

--- Find the last cue that has started. Returns nil before the first cue.
function M.at(cues, position_ms)
  local lo, hi = 1, #cues
  while lo <= hi do
    local mid = math.floor((lo + hi) / 2)
    if cues[mid].start_ms <= position_ms then lo = mid + 1 else hi = mid - 1 end
  end
  return cues[hi]
end

return M

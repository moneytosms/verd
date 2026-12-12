local M = {}
local report = require("verd.report")
local defaults = { bin = "verd", save = false, quickfix = true, panel = "always", height = 13 }
local opts = defaults
local active, last_run, output
local levels = vim.log.levels

local function notify(message, level)
  vim.notify(message, level or levels.INFO, { title = "Verd" })
end

function M.setup(config)
  opts = vim.tbl_extend("force", defaults, config or {})
  assert(vim.tbl_contains({ "always", "errors", "never" }, opts.panel), "Verd: invalid panel mode")
  assert(type(opts.height) == "number" and opts.height >= 1 and opts.height % 1 == 0, "Verd: invalid height")
  assert(type(opts.bin) == "string" and opts.bin ~= "", "Verd: invalid executable")
end

function M.binary()
  return opts.bin
end

function M.results()
  if not output then return notify("No Verd results yet.", levels.WARN) end
  report.show(output, opts.height)
end

local function display(lines, code)
  output = lines
  if report.visible() or opts.panel == "always" or (opts.panel == "errors" and code ~= 0) then
    M.results()
  else
    notify(lines[1], code == 0 and levels.INFO or code == 1 and levels.WARN or levels.ERROR)
  end
end

local function idle()
  if not active then return true end
  notify("Verd is busy. Run :VerdStop to stop waiting.", levels.WARN)
end

local function finish(job, result, callback)
  if active ~= job then return end -- a cancelled process may still invoke on_exit
  active = nil
  local raw = vim.trim(result.stdout or "")
  local err = vim.trim(result.stderr or "")
  if not callback then
    local text = vim.trim(raw .. "\n" .. err)
    if text == "" then text = "Verd exited with code " .. result.code end
    return display(vim.split(text, "\n", { plain = true }), result.code)
  end

  local ok, data = pcall(vim.json.decode, raw, { luanil = { object = true } })
  if not ok or type(data) ~= "table" or data.schema_version ~= 1 then
    return notify("Expected Verd API v1. Update the CLI and run :VerdDoctor. " .. err, levels.ERROR)
  end
  if not data.ok or type(data.result) ~= "table" then
    return notify((data.error or {}).message or "Invalid Verd response. Try :VerdDoctor.", levels.ERROR)
  end
  callback(data.result, result.code)
end

local function run(args, callback)
  if not idle() then return end
  if vim.fn.executable(opts.bin) ~= 1 then
    return notify("Cannot find " .. opts.bin .. ". Install verd or set setup({ bin = '/path/to/verd' }).", levels.ERROR)
  end
  local job = {}
  local ok, process = pcall(vim.system, vim.list_extend({ opts.bin }, args), { text = true },
    vim.schedule_wrap(function(result)
      local success, err = pcall(finish, job, result, callback)
      if not success then notify("Verd: " .. tostring(err), levels.ERROR) end
    end))
  if not ok then return notify("Cannot start Verd: " .. tostring(process), levels.ERROR) end
  job.process = process
  active = job
  notify("Running verd " .. (args[1] == "api" and args[2] or args[1]) .. "…")
  return true
end

function M.stop()
  if not active then return notify("No Verd job running.") end
  local job = active
  active = nil
  job.process:kill("sigint")
  notify("Stopped waiting. This cannot withdraw a Submission.")
end

function M.doctor()
  run({ "api", "doctor" }, function(result, code)
    display(report.doctor(result), code)
  end)
end

local function open_in_place()
  local win, buf = vim.api.nvim_get_current_win(), vim.api.nvim_get_current_buf()
  return function(result)
    if not vim.api.nvim_win_is_valid(win) or vim.api.nvim_win_get_buf(win) ~= buf or vim.bo[buf].modified then
      return notify("Solution ready: " .. result.path .. ". Open it when ready.", levels.WARN)
    end
    if vim.fn.filereadable(result.path) ~= 1 then
      return notify("Cannot read Solution: " .. result.path, levels.ERROR)
    end
    local target = vim.fn.bufadd(result.path)
    vim.bo[target].buflisted = true
    vim.fn.bufload(target)
    vim.api.nvim_win_set_buf(win, target)
    vim.api.nvim_win_set_cursor(win, { math.max(1, math.min(result.line or 1, vim.api.nvim_buf_line_count(target))), 0 })
  end
end

function M.open(id, lang, ...)
  if select("#", ...) > 0 then return notify("Usage: :VerdOpen ID [language]", levels.ERROR) end
  local args = { "api", "edit", id }
  if lang then vim.list_extend(args, { "--lang", lang }) end
  run(args, open_in_place())
end

function M.learn(lang)
  local args = { "learn", "--json" }
  if lang then vim.list_extend(args, { "--lang", lang }) end
  local open = open_in_place()
  run(args, function(result)
    open(result)
    output = report.problem(result)
    M.results()
  end)
end

local function history(cmd, prompt, format_item, callback)
  run({ cmd, "list", "--json" }, function(result)
    if not result.items or #result.items == 0 then return notify("No entries yet: " .. prompt) end
    vim.ui.select(result.items, { prompt = prompt, format_item = format_item }, function(item)
      if item then callback(item) end
    end)
  end)
end

function M.redo(action, ...)
  if action then
    if action ~= "add" and action ~= "done" and action ~= "later" then
      return notify("Usage: :VerdRedo [add [note] | later | done]", levels.ERROR)
    end
    if action ~= "add" and select("#", ...) > 0 then
      return notify("Only :VerdRedo add accepts a note.", levels.ERROR)
    end
    local path = vim.api.nvim_buf_get_name(0)
    if vim.bo.buftype ~= "" or vim.fn.filereadable(path) ~= 1 then
      return notify("Open a saved Verd Solution first.", levels.ERROR)
    end
    local args = { "redo", action, path, "--json" }
    if select("#", ...) > 0 then table.insert(args, table.concat({ ... }, " ")) end
    return run(args, function(result)
      notify(("Updated review queue: %d scheduled."):format(#(result.items or {})))
    end)
  end
  history("redo", "Verd: review a Solution", function(item)
    return ("%s  %s  %s"):format(os.date("%Y-%m-%d", item.due), item.id, item.note or "")
  end, open_in_place())
end

function M.replay()
  history("replay", "Verd: inspect a counterexample", function(item)
    return item.id .. "  " .. item.verdict .. "  " .. item.name
  end, function(item)
    run({ "replay", "show", item.path, "--json" }, function(result)
      output = report.replay(result)
      M.results()
    end)
  end)
end

local function pick(refresh, ...)
  local args = { "api", "list", "--limit", "50" }
  if refresh then table.insert(args, "--refresh") end
  if select("#", ...) > 0 then vim.list_extend(args, { "--query", table.concat({ ... }, " ") }) end
  run(args, function(result)
    if not result.problems or #result.problems == 0 then
      return notify("No matching Problems. Try a different query or :VerdPick! to refresh the catalog.", levels.WARN)
    end
    vim.ui.select(result.problems, {
      prompt = ("Verd: choose a Problem (%d of %d)"):format(#result.problems, result.total),
      format_item = function(p) return p.id .. "  " .. p.name end,
    }, function(choice)
      if choice then M.open(choice.id) end
    end)
  end)
end

function M.pick(...) pick(false, ...) end
function M.refresh(...) pick(true, ...) end

function M.problem(id)
  run({ "api", "problem", id }, function(result)
    output = report.problem(result)
    M.results()
  end)
end

local function solution(action, buf)
  if not idle() then return end
  if not vim.api.nvim_buf_is_loaded(buf) or vim.bo[buf].buftype ~= "" then
    return notify("Open a Verd Solution first.", levels.ERROR)
  end
  local path = vim.api.nvim_buf_get_name(buf)
  if path == "" then return notify("Save a Solution inside the Verd workspace first.", levels.ERROR) end
  if action == "submit" then
    if not vim.fs.basename(path):match("^main%..+$") then
      return notify("Submit from the main Solution, not a helper file.", levels.ERROR)
    end
    if vim.fn.confirm("Submit " .. path .. " via Verd?", "&Cancel\n&Submit", 1) ~= 2 then return end
  end
  if vim.bo[buf].modified and opts.save then
    local ok, err = pcall(vim.api.nvim_buf_call, buf, function() vim.cmd("silent update") end)
    if not ok then return notify(tostring(err), levels.ERROR) end
  end
  if vim.bo[buf].modified or vim.fn.filereadable(path) ~= 1 or vim.api.nvim_buf_get_name(buf) ~= path then
    return notify("Save the Solution before running Verd.", levels.ERROR)
  end
  local started
  if action == "test" then
    local tick = vim.api.nvim_buf_get_changedtick(buf)
    started = run({ "api", "test", path }, function(result, code)
      local changed = not vim.api.nvim_buf_is_loaded(buf) or vim.api.nvim_buf_get_changedtick(buf) ~= tick
      local lines = report.test(result, opts.quickfix and not changed)
      if changed then table.insert(lines, 1, "Earlier run: the Solution changed. Use :VerdRerun.") end
      display(lines, code)
    end)
  else
    started = run({ action, path })
  end
  if started and action ~= "submit" then last_run = { action = action, buf = buf, path = path } end
end

function M.test() solution("test", vim.api.nvim_get_current_buf()) end
function M.stress() solution("stress", vim.api.nvim_get_current_buf()) end
function M.submit() solution("submit", vim.api.nvim_get_current_buf()) end

function M.rerun()
  if not last_run or not vim.api.nvim_buf_is_loaded(last_run.buf)
      or vim.api.nvim_buf_get_name(last_run.buf) ~= last_run.path then
    return notify("Use :VerdTest or :VerdStress in a Solution first.", levels.WARN)
  end
  solution(last_run.action, last_run.buf)
end

return M

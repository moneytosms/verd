local M = {}
local report = require("verd.report")
local defaults = { bin = "verd", save = false, quickfix = true, panel = "always", height = 13, confirm = true }
local opts = defaults
local active, last_run, output, counterexample
local revealed = {} -- editorial hints opened so far, by Problem
local levels = vim.log.levels

local session, skew = nil, 0 -- the contest or round that is running, as last seen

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

-- Show progress without a notification for every line.
local function progress(lines)
  output = lines
  if report.visible() or opts.panel == "always" then M.results() end
end

local function idle()
  if not active then return true end
  notify("Verd is busy. Run :VerdStop to stop waiting.", levels.WARN)
end

local function finish(job, result, callback)
  if active ~= job then return end -- a cancelled process may still invoke on_exit
  active = nil
  local raw = vim.trim(job.text or result.stdout or "")
  local err = vim.trim(result.stderr or "")
  if job.done then return job.done(vim.trim(raw .. "\n" .. err), result.code) end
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

-- extra.stdin is text for the process; extra.live reports lines as they arrive.
local function run(args, callback, extra)
  extra = extra or {}
  if not idle() then return end
  if vim.fn.executable(opts.bin) ~= 1 then
    return notify("Cannot find " .. opts.bin .. ". Install verd or set setup({ bin = '/path/to/verd' }).", levels.ERROR)
  end
  local job = { done = extra.done }
  local system = { text = true, stdin = extra.stdin }
  if extra.live then
    job.text = ""
    system.stdout = function(_, data)
      if not data then return end
      job.text = job.text .. data
      vim.schedule(function()
        if active == job then extra.live(vim.split(vim.trim(job.text), "\n", { plain = true })) end
      end)
    end
  end
  local ok, process = pcall(vim.system, vim.list_extend({ opts.bin }, args), system,
    vim.schedule_wrap(function(result)
      local success, err = pcall(finish, job, result, callback)
      if not success then notify("Verd: " .. tostring(err), levels.ERROR) end
    end))
  if not ok then return notify("Cannot start Verd: " .. tostring(process), levels.ERROR) end
  job.process = process
  active = job
  if not extra.quiet then notify("Running verd " .. (args[1] == "api" and args[2] or args[1]) .. "…") end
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

-- The Problem a Solution belongs to, from <contest>/<index>/main.ext or cses/<id>/main.ext.
local function problem_id(path)
  local a, b = path:match("([^/]+)/([^/]+)/[^/]+$")
  if a == "cses" then return "cses:" .. b end
  return a and a:match("^%d+$") and a .. b
end

-- A saved file on disk, and the Problem it belongs to.
local function current()
  local path = vim.api.nvim_buf_get_name(0)
  local id = vim.bo.buftype == "" and vim.fn.filereadable(path) == 1 and problem_id(path)
  if not id then return notify("Open a saved Verd Solution first.", levels.ERROR) end
  return path, id
end

local function stress(path)
  run({ "api", "stress", "files", path }, function(made)
    for _, file in ipairs(made.files or {}) do
      if file.kind == "brute" and file.untouched then
        for _, helper in ipairs(made.files) do vim.cmd.tabedit(vim.fn.fnameescape(helper.path)) end
        return notify("Write the slow answer in brute and check gen, then run :VerdStress from the Solution.")
      end
    end
    run({ "api", "stress", "run", path }, function(result)
      local found = result.kind == "mismatch" or result.kind == "solution-re" or result.kind == "solution-tle"
      counterexample = found and { path = path, input = result.input, expected = result.expected } or nil
      display(report.stress(result), result.kind == "limit" and 0 or 1)
    end)
  end)
  return active ~= nil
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
    if opts.confirm and vim.fn.confirm("Submit " .. path .. " via Verd?", "&Cancel\n&Submit", 1) ~= 2 then return end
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
      -- This run may have changed the score the statusline shows.
      if session then
        local shown = output
        run({ "api", "contest", "status" }, function(now) take(now); output = shown end, { quiet = true })
      end
    end)
  elseif action == "stress" then
    started = stress(path)
  else
    started = run({ action, path }, nil, { live = progress })
  end
  if started and action ~= "submit" then last_run = { action = action, buf = buf, path = path } end
end

function M.test() solution("test", vim.api.nvim_get_current_buf()) end
function M.stress() solution("stress", vim.api.nvim_get_current_buf()) end
function M.submit() solution("submit", vim.api.nvim_get_current_buf()) end

function M.big()
  local path = current()
  if not path then return end
  run({ "api", "big", path }, function(result)
    display(report.big(result), result.status == "slow" and 1 or 0)
  end)
end

-- Edit a new Custom Test in a split; :w saves it. A counterexample from
-- :VerdStress is filled in, ready to keep.
local divider = "--- expected output below this line ---"
function M.addtest()
  local path, id = current()
  if not path then return end
  local seed = counterexample and counterexample.path == path and counterexample or {}
  local lines = vim.split((seed.input or ""):gsub("\n$", ""), "\n", { plain = true })
  table.insert(lines, divider)
  vim.list_extend(lines, vim.split((seed.expected or ""):gsub("\n$", ""), "\n", { plain = true }))
  local buf = vim.api.nvim_create_buf(false, true)
  vim.bo[buf].buftype = "acwrite"
  vim.bo[buf].bufhidden = "wipe"
  vim.api.nvim_buf_set_name(buf, ("verd://%s/new-test-%d"):format(id, buf))
  vim.api.nvim_buf_set_lines(buf, 0, -1, false, lines)
  vim.bo[buf].modified = false
  vim.api.nvim_create_autocmd("BufWriteCmd", { buffer = buf, callback = function()
    local text, at = vim.api.nvim_buf_get_lines(buf, 0, -1, false), nil
    for i, line in ipairs(text) do
      if line == divider then at = i break end
    end
    if not at then return notify("Keep the divider line between input and expected output.", levels.ERROR) end
    local case = vim.json.encode({
      input = table.concat(text, "\n", 1, at - 1) .. "\n",
      expected = table.concat(text, "\n", at + 1) .. "\n",
    })
    run({ "api", "cases", "save", path }, function(result)
      counterexample = nil
      if vim.api.nvim_buf_is_valid(buf) then vim.api.nvim_buf_delete(buf, { force = true }) end
      notify("Saved " .. result.name .. ".")
    end, { stdin = case })
  end })
  vim.api.nvim_open_win(buf, true, { split = "below", height = opts.height })
end

function M.deletetest()
  local path = current()
  if not path then return end
  run({ "api", "cases", "list", path }, function(result)
    local custom = vim.tbl_filter(function(t) return t.custom end, result.tests or {})
    if #custom == 0 then return notify("No Custom Tests here. Sample Tests cannot be deleted.") end
    vim.ui.select(custom, { prompt = "Verd: delete a Custom Test", format_item = function(t)
      return t.name .. "  " .. vim.split(t.input, "\n")[1]
    end }, function(t)
      if not t then return end
      run({ "api", "cases", "delete", path, "--name", t.name }, function() notify("Deleted " .. t.name .. ".") end)
    end)
  end)
end

-- Each call opens one more hint; with ! everything.
function M.editorial(all)
  local path, id = current()
  if not path then return end
  local n = revealed[id] or 0
  local args = { "editorial" }
  if all then table.insert(args, "--all") else vim.list_extend(args, { "--reveal", tostring(n) }) end
  table.insert(args, path)
  if run(args) then revealed[id] = n + 1 end
end

function M.mark(status)
  local path, id = current()
  if not path then return end
  status = status or "solved"
  if status ~= "solved" and status ~= "clear" then return notify("Usage: :VerdMark [solved|clear]", levels.ERROR) end
  run({ "api", "mark", id, status }, function(result) notify(id .. " is " .. result.status .. ".") end)
end

function M.sync()
  run({ "api", "sync" }, function(result)
    notify(("Synced %s: %d new Submissions."):format(result.handle, result.submissions))
  end)
end

-- Insert a library snippet below the cursor.
function M.snippet(name)
  local path = current()
  if not path then return end
  local buf, win = vim.api.nvim_get_current_buf(), vim.api.nvim_get_current_win()
  -- Ask verd which language this is: the extension alone does not say.
  run({ "api", "doctor" }, function(health)
    local ext = vim.fn.fnamemodify(path, ":e")
    local lang = ({ py = "python", rs = "rust", js = "javascript", cc = "cpp" })[ext] or ext
    if not vim.tbl_contains(health.languages or {}, lang) then lang = health.lang end
    local function insert(choice)
      run({ "snippet", "--lang", lang, choice }, nil, { done = function(text, code)
        if code ~= 0 then return notify(text, levels.ERROR) end
        if not vim.api.nvim_win_is_valid(win) or vim.api.nvim_win_get_buf(win) ~= buf then return end
        local row = vim.api.nvim_win_get_cursor(win)[1]
        vim.api.nvim_buf_set_lines(buf, row, row, false, vim.split(text, "\n", { plain = true }))
      end })
    end
    if name then return insert(name) end
    run({ "snippet", "--lang", lang, "--list" }, nil, { done = function(text, code)
      if code ~= 0 then return notify(text, levels.ERROR) end
      vim.ui.select(vim.split(text, "\n", { plain = true }), { prompt = "Verd: insert a snippet" }, function(line)
        if line then insert(line:match("^%S+")) end
      end)
    end })
  end)
end

-- New Solutions in this language start from this file, with the cursor here.
function M.template(action)
  local path = current()
  if not path then return end
  local args = { "api", "template", action or "save", path }
  if not action then
    if vim.bo.modified then return notify("Save the Solution first.", levels.ERROR) end
    table.insert(args, tostring(vim.api.nvim_win_get_cursor(0)[1]))
  elseif action ~= "undo" and action ~= "reset" then
    return notify("Usage: :VerdTemplate [undo|reset]", levels.ERROR)
  end
  run(args, function(result)
    notify(action and ("Template for %s restored."):format(result.lang)
      or ("New %s files start with this code. :VerdTemplate undo takes it back."):format(result.lang))
  end)
end

-- Pairing shows a private key and asks a question, so it gets a real terminal.
function M.pair()
  if vim.fn.executable(opts.bin) ~= 1 then return notify("Cannot find " .. opts.bin .. ".", levels.ERROR) end
  vim.cmd("botright 14new")
  vim.fn.termopen({ opts.bin, "pair" })
  vim.cmd.startinsert()
end

local function take(result)
  session = result.active and result or nil
  if result.now then skew = result.now - os.time() end
  output = report.contest(result, skew)
  return result
end
local function show(result)
  take(result)
  M.results()
end

-- For a statusline: "1:02:33 left  solved 2/5", or "" with nothing running. It never starts a process.
function M.status()
  if not session then return "" end
  return report.left(session, skew) .. "  " .. (session.score or "")
end

local function open_contest_problem(step)
  run({ "api", "contest", "status" }, function(result)
    take(result)
    local problems = result.problems or {}
    if #problems == 0 then return M.results() end
    local id, at = problem_id(vim.api.nvim_buf_get_name(0)), nil
    for i, p in ipairs(problems) do
      if p.id == id then at = i end
    end
    at = at and (at - 1 + step) % #problems + 1 or step > 0 and 1 or #problems
    M.open(problems[at].id)
  end)
end

local function start_contest(contest)
  local function start(practice)
    local args = { "api", "contest", "start", tostring(contest.id) }
    if practice then table.insert(args, "--practice") end
    run(args, show)
  end
  if contest.phase ~= "past" then return start() end
  vim.ui.select({ "Virtual: against the clock, as it was", "Practice: no time limit" },
    { prompt = contest.name }, function(_, i)
      if i then start(i == 2) end
    end)
end

-- :VerdContest [next|prev|end|words of a name or an ID]. Alone it shows the running one.
function M.contest(...)
  local word, query = ..., table.concat({ ... }, " ")
  if word == "next" then return open_contest_problem(1) end
  if word == "prev" then return open_contest_problem(-1) end
  if word == "end" then
    return run({ "api", "contest", "status" }, function(now)
      local kind = now.mode == "round" and "round" or "contest"
      if not now.active then return show(now) end
      if opts.confirm and vim.fn.confirm("End " .. now.name .. "?", "&Cancel\n&End", 1) ~= 2 then return end
      run({ "api", kind, "end" }, show)
    end)
  end
  local function list()
    local args = { "api", "contests", "--limit", "50" }
    if query ~= "" then vim.list_extend(args, { "--query", query }) end
    run(args, function(result)
      if #(result.contests or {}) == 0 then return notify("No contest matches.", levels.WARN) end
      vim.ui.select(result.contests, {
        prompt = ("Verd: choose a contest (%d of %d)"):format(#result.contests, result.total),
        format_item = function(c)
          return ("%d  %-8s  %s  %s"):format(c.id, c.phase, c.start > 0 and os.date("%Y-%m-%d %H:%M", c.start) or "", c.name)
        end,
      }, function(choice)
        if choice then start_contest(choice) end
      end)
    end)
  end
  if query ~= "" then return list() end
  run({ "api", "contest", "status", "--refresh" }, function(result)
    if result.active then return show(result) end
    take(result)
    list()
  end)
end

-- :VerdRound [end | pass | count minutes [low-high] [topic] | problem IDs]. Alone: three in an hour,
-- or the one that is running.
function M.round(...)
  local words = { ... }
  if words[1] == "end" then return M.contest("end") end
  if words[1] == "pass" then
    local path, id = current()
    if path then run({ "api", "round", "pass", id }, show) end
    return
  end
  local args = { "api", "round", "start" }
  if #words > 0 and not words[1]:match("^%d+$") then
    vim.list_extend(args, words)
  elseif #words > 0 then
    vim.list_extend(args, { "--count", words[1], "--minutes", words[2] or "60" })
    local topic = 3
    local low, high = (words[3] or ""):match("^(%d+)-(%d+)$")
    if low then
      vim.list_extend(args, { "--min", low, "--max", high })
      topic = 4
    end
    if words[topic] then vim.list_extend(args, { "--topic", table.concat(words, " ", topic) }) end
  end
  local function start()
    run(args, function(result)
      show(result)
      M.open(result.problems[1].id)
    end)
  end
  if #words > 0 then return start() end
  run({ "api", "contest", "status" }, function(now)
    if now.active then return show(now) end
    start()
  end)
end

function M.progress()
  run({ "stats" }, nil, { done = function(text, code)
    if code ~= 0 then return notify(text, levels.ERROR) end
    output = vim.split(text, "\n", { plain = true })
    M.results()
  end })
end

function M.rerun()
  if not last_run or not vim.api.nvim_buf_is_loaded(last_run.buf)
      or vim.api.nvim_buf_get_name(last_run.buf) ~= last_run.path then
    return notify("Use :VerdTest or :VerdStress in a Solution first.", levels.WARN)
  end
  solution(last_run.action, last_run.buf)
end

return M

-- From the repository root: nvim -u NONE -i NONE --headless -l nvim/tests/smoke.lua
local api = vim.api
local fn = vim.fn
local dir = fn.tempname() .. " verd $(echo wrong);&"
fn.mkdir(dir, "p")
dir = vim.uv.fs_realpath(dir) -- macOS keeps temporary files behind a symlink
local file = dir .. "/main.cpp"
local fake = dir .. "/fake verd"
local log = dir .. "/log"
local function contains(text, part) return text:find(part, 1, true) ~= nil end
local message = ""
local function wait(predicate)
  assert(vim.wait(4000, predicate, 10), "Timed out. Last notification: " .. message)
end
local function output()
  for _, win in ipairs(api.nvim_list_wins()) do
    local buf = api.nvim_win_get_buf(win)
    if vim.bo[buf].filetype == "verd" then
      assert(not vim.bo[buf].modifiable and not vim.bo[buf].modeline)
      return table.concat(api.nvim_buf_get_lines(buf, 0, -1, false), "\n")
    end
  end
  return ""
end
local function expect(text) wait(function() return contains(output(), text) end) end
local function notified(text) wait(function() return contains(message, text) end) end
local function reply(result, code)
  vim.env.VERD_REPLY = vim.json.encode({ schema_version = 1, ok = true, result = result })
  vim.env.VERD_CODE = tostring(code or 0)
end
local function args(...)
  local got = fn.readfile(log)
  assert(vim.deep_equal(got, { ... }), "argv mismatch: " .. vim.inspect(got))
end

local function test()
  vim.opt.runtimepath:prepend(fn.getcwd())
  vim.cmd("syntax enable")
  vim.cmd("runtime plugin/verd.lua")
  vim.cmd("runtime plugin/verd.lua")
  assert(not package.loaded.verd and fn.exists(":VerdTest") == 2)
  assert(fn.maparg("<leader>vt", "n") == "")
  vim.notify = function(msg) message = msg end
  local verd = require("verd")
  verd.setup({ bin = fake })
  vim.cmd("VerdDoctor")
  notified("Cannot find")
  vim.cmd("VerdTest")
  notified("Save a Solution")
  fn.writefile({ "#!/bin/sh", 'printf "%s\\n" "$@" > "$VERD_LOG"', 'if [ -n "$VERD_FIRST" ]; then echo "$VERD_FIRST"; sleep 0.3; fi',
    'if [ -n "$VERD_STDIN" ]; then cat > "$VERD_STDIN"; fi', 'if [ -n "$VERD_DELAY" ]; then sleep 0.2; fi',
    'printf "%s\\n" "$VERD_REPLY"', 'exit "$VERD_CODE"' }, fake)
  fn.setfperm(fake, "rwx------")
  vim.env.VERD_LOG = log
  fn.writefile({ "int main() {", "}" }, file)
  reply({ path = file, line = 2 })
  vim.cmd("VerdOpen 1900A cpp")
  wait(function() return api.nvim_buf_get_name(0) == file end)
  args("api", "edit", "1900A", "--lang", "cpp")
  assert(vim.bo.buflisted, "Solution should be available via :ls and the buffer picker")
  assert(api.nvim_win_get_cursor(0)[1] == 2)
  local buf = api.nvim_get_current_buf()

  api.nvim_buf_set_lines(buf, 0, 0, false, { "// update" })
  vim.cmd("VerdTest")
  notified("Save the Solution")
  args("api", "edit", "1900A", "--lang", "cpp")
  verd.setup({ bin = fake, save = true })
  local result = {
    id = "1900A", path = file, passed = 0, total = 1, verdict = "WA",
    tests = { { name = "sample-1", verdict = "WA", input = "a\nb\n", expected = "9", actual = "8",
      stderr = "trace", hint = "Inspect\nline 1" } },
  }
  reply(result, 1)
  vim.cmd("VerdTest")
  expect("Expected\n  9\nActual\n  8")
  assert(contains(output(), "Stderr\n  trace") and contains(output(), "Input\n  a\n  b"))
  assert(not vim.bo.modified and api.nvim_get_current_buf() == buf)
  args("api", "test", file)

  result.verdict, result.tests, result.compile_error = "CE", vim.NIL, "expected ;"
  result.diagnostics = { { file = file, line = 2, column = 4, message = "expected ;", severity = "error" } }
  reply(result, 1)
  vim.cmd("VerdRerun")
  expect("Compiler\n  expected ;")
  local qf = fn.getqflist()[1]
  assert(qf.bufnr == buf and qf.lnum == 2 and qf.col == 4 and qf.type == "E")
  result.verdict, result.passed, result.diagnostics, result.compile_error = "AC", 1, nil, nil
  reply(result)
  vim.cmd("VerdTest")
  expect("AC  1/1 passed")
  assert(#fn.getqflist() == 0)
  fn.setqflist({}, " ", { title = "another plugin", items = { { text = "keep" } } })
  reply({ id = "1900A", path = file, verdict = "AC", passed = 2, total = 2 })
  vim.cmd("VerdTest")
  expect("AC  2/2 passed")
  assert(fn.getqflist()[1].text == "keep")

  local confirm = fn.confirm
  fn.confirm = function(_, _, default) assert(default == 1); return 1 end
  vim.cmd("VerdSubmit")
  args("api", "test", file)
  fn.confirm = function() return 2 end
  vim.env.VERD_REPLY = "submission confirmed by fake CLI"
  vim.cmd("VerdSubmit")
  expect("submission confirmed")
  args("submit", file)
  local function settle() vim.wait(150, function() return false end) end
  settle() -- output arrives before the process exits
  -- Each status shows up while the Submission is still being judged.
  fn.confirm = function() error("confirm is off") end
  verd.setup({ bin = fake, save = true, confirm = false })
  vim.env.VERD_FIRST = "Testing on test 3"
  vim.env.VERD_REPLY = "Accepted"
  vim.cmd("VerdSubmit")
  expect("Testing on test 3")
  assert(not contains(output(), "Accepted"), "Status should stream, not wait for the end")
  expect("Accepted")
  settle()
  vim.env.VERD_FIRST = nil
  verd.setup({ bin = fake, save = true })
  fn.confirm = confirm
  reply(result)
  vim.cmd("VerdRerun")
  expect("AC  1/1 passed")
  args("api", "test", file)
  -- An unwritten brute is opened, not run.
  local helper = dir .. "/brute.cpp"
  fn.writefile({ "" }, helper)
  reply({ files = { { kind = "brute", path = helper, untouched = true } } })
  vim.cmd("VerdStress")
  wait(function() return api.nvim_buf_get_name(0) == helper end)
  args("api", "stress", "files", file)
  vim.cmd("tabclose")
  reply({ files = {}, kind = "mismatch", iterations = 14, time_ms = 900, input = "2 3\n1 2\n", expected = "9\n", actual = "8\n" })
  vim.cmd("VerdRerun")
  expect("Counterexample: the answers differ")
  args("api", "stress", "run", file)
  -- Keep it as a Custom Test.
  fn.mkdir(dir .. "/1900/A", "p")
  local placed = dir .. "/1900/A/main.cpp"
  fn.writefile({ "int main() {}" }, placed)
  vim.cmd.edit(fn.fnameescape(placed))
  vim.cmd("VerdStress")
  wait(function() return fn.readfile(log)[3] == "run" end)
  vim.wait(200, function() return false end)
  vim.env.VERD_STDIN = dir .. "/stdin"
  vim.cmd("VerdAddTest")
  assert(vim.deep_equal(api.nvim_buf_get_lines(0, 0, -1, false),
    { "2 3", "1 2", "--- expected output below this line ---", "9" }))
  reply({ name = "custom-1", tests = {} })
  vim.cmd("write")
  notified("Saved custom-1")
  args("api", "cases", "save", placed)
  assert(vim.deep_equal(vim.json.decode(table.concat(fn.readfile(dir .. "/stdin"), "\n")), { input = "2 3\n1 2\n", expected = "9\n" }))
  vim.env.VERD_STDIN = nil
  assert(api.nvim_buf_get_name(0) == placed)
  vim.ui.select = function(items, _, cb) assert(#items == 1 and items[1].name == "custom-1"); cb(items[1]) end
  reply({ tests = { { name = "sample-1", input = "1" }, { name = "custom-1", custom = true, input = "2" } } })
  vim.cmd("VerdDeleteTest")
  notified("Deleted custom-1")
  args("api", "cases", "delete", placed, "--name", "custom-1")

  reply({ status = "slow", name = "n", n = 200000, time_ms = 3000, limit_ms = 1000 })
  vim.cmd("VerdBig")
  expect("Too slow")
  reply({ id = "1900A", status = "solved" })
  vim.cmd("VerdMark")
  notified("1900A is solved")
  args("api", "mark", "1900A", "solved")
  vim.env.VERD_REPLY = "> Hint 1"
  vim.cmd("VerdEditorial")
  expect("Hint 1")
  args("editorial", "--reveal", "0", placed)
  vim.env.VERD_REPLY = "> Hint 2"
  vim.cmd("VerdEditorial")
  expect("Hint 2")
  args("editorial", "--reveal", "1", placed)
  vim.env.VERD_REPLY = "> Everything"
  vim.cmd("VerdEditorial!")
  expect("Everything")
  args("editorial", "--all", placed)
  reply({ handle = "me", submissions = 3 })
  vim.cmd("VerdSync")
  notified("3 new Submissions")
  reply({ lang = "cpp", changed = true })
  vim.cmd("VerdTemplate")
  notified("New cpp files")
  args("api", "template", "save", placed, "1")

  -- Contests and rounds.
  local now = os.time()
  local problems = { { id = "1900A", label = "A", name = "One", status = "solved", result = "12m" },
    { id = "1900B", label = "B", name = "Two", status = "unsolved", result = "" } }
  assert(verd.status() == "")
  vim.ui.select = function(items, o, cb)
    if type(items[1]) == "table" then
      assert(contains(o.format_item(items[1]), "Round 911"))
      reply({ active = true, mode = "virtual", name = "Round 911", start = now, ["end"] = now + 7200, now = now, score = "solved 1/2", problems = problems })
    end
    cb(items[1], 1)
  end
  reply({ total = 1, contests = { { id = 1900, name = "Round 911", phase = "past", start = 1700000000 } } })
  vim.cmd("VerdContest round 911")
  expect("✓ A   1900A      12m")
  args("api", "contest", "start", "1900")
  assert(verd.status():match("^%d:%d%d:%d%d left  solved 1/2$"), verd.status())
  vim.cmd("VerdContest")
  settle()
  args("api", "contest", "status", "--refresh")
  reply({ active = true, mode = "virtual", name = "Round 911", start = now, problems = problems, path = file, score = "" })
  vim.cmd("VerdContest next")
  wait(function() return fn.readfile(log)[2] == "edit" end)
  args("api", "edit", "1900B")
  settle()
  api.nvim_set_current_buf(fn.bufnr(placed))
  fn.confirm = function() return 2 end
  reply({ active = false, mode = "virtual", name = "Round 911", start = now, report = "/w/report.md", problems = {} })
  vim.cmd("VerdContest end")
  settle()
  args("api", "contest", "status")
  assert(verd.status() == "")
  reply({ active = true, mode = "round", name = "Mine", start = now, ["end"] = now + 60, now = now, problems = problems, path = file, score = "" })
  vim.cmd("VerdRound 2 45 1200-1600 dp")
  wait(function() return fn.readfile(log)[2] == "edit" end)
  expect("round  ")
  settle()
  api.nvim_set_current_buf(fn.bufnr(placed))
  vim.cmd("VerdRound pass")
  settle()
  args("api", "round", "pass", "1900A")
  vim.cmd("VerdRound end")
  settle()
  args("api", "round", "end")
  fn.confirm = confirm
  reply({ active = false })
  vim.cmd("VerdContest end")
  expect("No contest or round is running")
  settle()
  vim.env.VERD_REPLY = "Rating 1342"
  vim.cmd("VerdProgress")
  expect("Rating 1342")
  args("stats")
  settle()
  api.nvim_set_current_buf(buf)

  vim.env.VERD_REPLY = "not json"
  vim.cmd("VerdTest")
  notified("Expected Verd API v1")
  vim.env.VERD_REPLY = vim.json.encode({ schema_version = 1, ok = false, error = { message = "outside workspace" } })
  vim.env.VERD_CODE = "2"
  vim.cmd("VerdTest")
  notified("outside workspace")
  reply({ healthy = false, checks = { { name = "g++", detail = "not installed", level = "fail" } } }, 1)
  vim.cmd("VerdDoctor")
  expect("[fail] g++: not installed")
  vim.cmd("checkhealth verd")
  assert(contains(table.concat(api.nvim_buf_get_lines(0, 0, -1, false), "\n"), "g++: not installed"))
  vim.cmd("close")
  api.nvim_set_current_buf(buf)

  reply({ id = "1900A", name = "Story", statement = "line one\nline two", samples = { { input = "X", output = "Y" } } })
  vim.cmd("VerdProblem 1900A")
  expect("Sample 1  Input\n  X\nOutput\n  Y")
  reply({ id = "0First", path = file, name = "Offline", statement = "Start here" })
  vim.cmd("VerdLearn python")
  expect("Start here")
  args("learn", "--json", "--lang", "python")

  local selected = false
  vim.ui.select = function(items, opts, cb)
    assert(contains(opts.format_item(items[1]), "1900A"))
    selected = true
    cb(nil)
  end
  reply({ total = 1, problems = { { id = "1900A", name = "Water" } } })
  vim.cmd("VerdPick fill water")
  wait(function() return selected end)
  args("api", "list", "--limit", "50", "--query", "fill water")
  selected = false
  vim.cmd("VerdPick! graph")
  wait(function() return selected end)
  args("api", "list", "--limit", "50", "--refresh", "--query", "graph")
  selected = false
  reply({ items = { { id = "1900A", path = file, due = 0 } } })
  vim.cmd("VerdRedo")
  wait(function() return selected end)
  args("redo", "list", "--json")
  vim.cmd("VerdRedo add retry graph")
  notified("1 scheduled")
  args("redo", "add", file, "--json", "retry graph")
  reply({ items = { { id = "1900A", path = file, verdict = "WA", name = "sample-1" } } })
  vim.ui.select = function(items, opts, cb)
    assert(contains(opts.format_item(items[1]), "1900A"))
    reply({ id = "1900A", path = file, verdict = "WA", name = "sample-1", input = "1", expected = "2", actual = "3" })
    cb(items[1])
  end
  vim.cmd("VerdReplay")
  expect("Expected\n  2\nActual\n  3")
  args("replay", "show", file, "--json")

  vim.env.VERD_DELAY = "yes"
  vim.env.VERD_REPLY = "old output"
  verd.setup({ bin = fake, save = true, confirm = false })
  vim.cmd("VerdSubmit")
  vim.cmd("VerdTest")
  notified("busy")
  vim.cmd("VerdStop")
  vim.env.VERD_DELAY = nil
  reply(result)
  vim.cmd("VerdTest")
  expect("AC  1/1 passed")
  vim.wait(300, function() return false end)
  assert(not contains(output(), "old output"))
  vim.cmd("VerdResults")
  assert(#api.nvim_list_wins() == 2)
  vim.env.VERD_DELAY = "yes"
  vim.cmd("VerdTest")
  api.nvim_buf_set_lines(0, 0, 0, false, { "// changed while running" })
  expect("Earlier run:")
  assert(fn.getqflist()[1].text == "keep")
end

local ok, err = xpcall(test, debug.traceback)
fn.delete(dir, "rf")
assert(ok, err)
print("verd.nvim: headless smoke passed")

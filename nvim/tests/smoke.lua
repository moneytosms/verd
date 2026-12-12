-- From the repository root: nvim -u NONE -i NONE --headless -l nvim/tests/smoke.lua
local api = vim.api
local fn = vim.fn
local dir = fn.tempname() .. " verd $(echo wrong);&"
fn.mkdir(dir, "p")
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
  fn.writefile({ "#!/bin/sh", 'printf "%s\\n" "$@" > "$VERD_LOG"', 'if [ -n "$VERD_DELAY" ]; then sleep 0.2; fi',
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
  fn.confirm = confirm
  reply(result)
  vim.cmd("VerdRerun")
  expect("AC  1/1 passed")
  args("api", "test", file)
  vim.env.VERD_REPLY = "mismatch at seed 2"
  vim.cmd("VerdStress")
  expect("mismatch at seed")
  args("stress", file)
  vim.env.VERD_REPLY = "stress complete"
  vim.cmd("VerdRerun")
  expect("stress complete")
  args("stress", file)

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
  vim.cmd("VerdStress")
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

-- VERD_BIN=/absolute/path/to/verd nvim -u NONE -i NONE --headless -l nvim/tests/offline.lua
-- Real CLI, local lesson only. Never invoke submit, login, sync or a network Problem.
local bin = assert(vim.env.VERD_BIN, "Set VERD_BIN to the new Verd CLI")
assert(bin:sub(1, 1) == "/" and vim.fn.executable(bin) == 1, "Set VERD_BIN to an absolute executable path")
local dir = vim.fn.tempname() .. " verd lesson"
assert(vim.fn.mkdir(dir, "p") == 1)
local real = vim.uv.fs_realpath(dir) -- what Neovim calls it where temporary files are behind a symlink
for _, name in ipairs({ "HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_RUNTIME_DIR" }) do
  vim.env[name] = dir
end

local function test()
  local message
  vim.notify = function(msg) message = msg end
  vim.opt.runtimepath:prepend(vim.fn.getcwd())
  vim.cmd("runtime plugin/verd.lua")
  require("verd").setup({ bin = bin })
  local function expect(text)
    local output = ""
    local ok = vim.wait(12000, function()
      for _, win in ipairs(vim.api.nvim_list_wins()) do
        local buf = vim.api.nvim_win_get_buf(win)
        if vim.bo[buf].filetype == "verd" then
          output = table.concat(vim.api.nvim_buf_get_lines(buf, 0, -1, false), "\n")
          return output:find(text, 1, true) ~= nil
        end
      end
    end, 10)
    assert(ok, ("Expected %q. Got %s: %s"):format(text, message, output))
  end

  vim.cmd("VerdLearn python")
  expect("One more table")
  assert(vim.api.nvim_buf_get_name(0) == real .. "/verd/0/First/main.py")
  vim.cmd("VerdTest")
  expect("WA  1/3 passed")
  vim.ui.select = function(items, _, cb) cb(assert(items[1])) end
  vim.cmd("VerdReplay")
  expect("0First  WA  sample-")
  vim.api.nvim_buf_set_lines(0, 0, -1, false, { "n, k = map(int, input().split())", "print((n + k - 1) // k)" })
  vim.cmd("silent write")
  vim.cmd("VerdRerun")
  expect("AC  3/3 passed")
  vim.cmd("VerdSnippet modpow")
  assert(vim.wait(5000, function()
    return table.concat(vim.api.nvim_buf_get_lines(0, 0, -1, false), "\n"):find("def modpow", 1, true)
  end), "snippet not inserted")
  vim.api.nvim_buf_set_lines(0, 0, -1, false, { "n, k = map(int, input().split())", "print((n + k - 1) // k)" })
  vim.cmd("silent write")
  vim.cmd("VerdAddTest")
  vim.api.nvim_buf_set_lines(0, 0, 1, false, { "9 4" })
  vim.api.nvim_buf_set_lines(0, -2, -1, false, { "3" })
  vim.cmd("write")
  assert(vim.wait(3000, function() return message:find("Saved custom-1", 1, true) end), message)
  vim.cmd("VerdTest")
  expect("AC  4/4 passed")
  vim.cmd("VerdDeleteTest")
  assert(vim.wait(3000, function() return message:find("Deleted custom-1", 1, true) end), message)
  vim.cmd("VerdRedo add check rounding")
  assert(vim.wait(3000, function() return message:find("1 scheduled", 1, true) end))
  vim.cmd("VerdRedo done")
  assert(vim.wait(3000, function() return message:find("Updated review queue", 1, true) end))
  vim.cmd("VerdProblem 0First")
  expect("Sample 3  Input")
  vim.cmd("VerdOpen 0First c")
  assert(vim.wait(5000, function() return vim.api.nvim_buf_get_name(0) == real .. "/verd/0/First/main.c" end))
  vim.api.nvim_buf_set_lines(0, 0, -1, false, { "int main(void) {", " return unknown;", "}" })
  vim.cmd("silent write")
  vim.cmd("VerdTest")
  expect("Compiler")
  local d = assert(vim.fn.getqflist()[1], "Need gcc on PATH for the compiler diagnostic check")
  assert(d.lnum == 2 and d.bufnr == vim.api.nvim_get_current_buf())
end

local ok, err = xpcall(test, debug.traceback)
vim.fn.delete(dir, "rf")
assert(ok, err)
print("verd.nvim: offline lesson, failure replay, fix and compiler diagnostic passed")

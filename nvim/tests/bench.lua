-- One cold Lua module load per Neovim process. Does not start verd or measure OS startup.
local clock = vim.uv.hrtime
vim.opt.runtimepath:prepend(vim.fn.getcwd())
local start = clock()
vim.cmd("runtime plugin/verd.lua")
local registered = clock()
assert(package.loaded.verd == nil)
require("verd")
local loaded = clock()
local report = require("verd.report")
local result = { id = "1900A", path = "/tmp/main.cpp", verdict = "WA", passed = 49, total = 50, tests = {} }
for i = 1, 50 do
  result.tests[i] = {
    verdict = i == 50 and "WA" or "AC", name = "sample-" .. i, time_ms = 3, memory_mb = 2.5,
    input = "2\n1 2", expected = "3", actual = "4",
  }
end
for _ = 1, 50 do report.test(result, false) end
local before = clock()
for _ = 1, 500 do report.test(result, false) end
local after = clock()
io.write(("%.2f %.2f %.2f\n"):format((registered - start) / 1e3, (loaded - registered) / 1e3,
  (after - before) / 500e3))

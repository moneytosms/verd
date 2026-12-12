local M = {}

function M.check()
  local health = vim.health
  health.start("verd.nvim")
  if not vim.system then return health.error("Neovim 0.10 or newer required") end
  local bin = require("verd").binary()
  if vim.fn.executable(bin) ~= 1 then
    return health.error("Cannot find " .. bin, { "Install verd or configure require('verd').setup({ bin = '/path/to/verd' })" })
  end
  health.ok(vim.fn.exepath(bin))
  local ok, result = pcall(function()
    return vim.system({ bin, "api", "doctor" }, { text = true }):wait(5000)
  end)
  if not ok then return health.error("Could not start Verd: " .. tostring(result)) end
  local decoded, data = pcall(vim.json.decode, result.stdout or "")
  if not decoded or type(data) ~= "table" or data.schema_version ~= 1 then
    return health.error("Expected Verd API v1. Update verd or try :VerdDoctor.")
  end
  if not data.ok then return health.error(data.error.message) end
  for _, check in ipairs(data.result.checks) do
    local message = check.name .. ": " .. check.detail
    if check.level == "ok" then health.ok(message)
    elseif check.level == "warn" then health.warn(message)
    else health.error(message) end
  end
end

return M

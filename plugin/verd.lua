-- Register commands only. No subprocess, keymap, listener or filetype hook on startup.
if vim.g.loaded_verd then return end
vim.g.loaded_verd = true

local function command(name, args, desc)
  vim.api.nvim_create_user_command("Verd" .. name, function(opts)
    if not vim.system then
      vim.notify("verd.nvim requires Neovim 0.10 or newer", vim.log.levels.ERROR)
      return
    end
    local verd = require("verd")
    if opts.bang then return verd.refresh(unpack(opts.fargs)) end
    verd[name:lower()](unpack(opts.fargs))
  end, { nargs = args, bang = name == "Pick", desc = "Verd: " .. desc })
end

command("Open", "+", "open a Problem by ID or URL, optionally specifying a language")
command("Learn", "?", "open the offline lesson, optionally specifying a language")
command("Redo", "*", "review a Solution, or add, postpone or complete a review")
command("Replay", 0, "inspect a saved counterexample without running code")
command("Pick", "*", "choose a Problem from the local catalog")
command("Problem", 1, "read a Problem and its samples")
command("Test", 0, "test the current Solution")
command("Rerun", 0, "repeat the last local test or stress run")
command("Stress", 0, "stress-test the current Solution")
command("Submit", 0, "confirm a Submission of the current Solution")
command("Results", 0, "show the latest output")
command("Stop", 0, "stop waiting for the current job")
command("Doctor", 0, "check the CLI and toolchain")

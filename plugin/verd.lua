-- Register commands only. No subprocess, keymap, listener or filetype hook on startup.
if vim.g.loaded_verd then return end
vim.g.loaded_verd = true

local function command(name, args, desc, bang)
  vim.api.nvim_create_user_command("Verd" .. name, function(opts)
    if not vim.system then
      vim.notify("verd.nvim requires Neovim 0.10 or newer", vim.log.levels.ERROR)
      return
    end
    local verd = require("verd")
    if opts.bang then return bang(verd, opts) end
    verd[name:lower()](unpack(opts.fargs))
  end, { nargs = args, bang = bang ~= nil, desc = "Verd: " .. desc })
end

command("Open", "+", "open a Problem by ID or URL, optionally specifying a language")
command("Learn", "?", "open the offline lesson, optionally specifying a language")
command("Redo", "*", "review a Solution, or add, postpone or complete a review")
command("Replay", 0, "inspect a saved counterexample without running code")
command("Pick", "*", "choose a Problem from the local catalog",
  function(verd, opts) verd.refresh(unpack(opts.fargs)) end)
command("Problem", 1, "read a Problem and its samples")
command("Contest", "*", "take a contest, show the running one, or next, prev and end")
command("Round", "*", "start a timed round, or show, pass and end it")
command("Progress", 0, "show your rating, topics and results")
command("Test", 0, "test the current Solution")
command("Rerun", 0, "repeat the last local test or stress run")
command("Stress", 0, "stress-test the current Solution")
command("Big", 0, "time the current Solution on a large input")
command("AddTest", 0, "write a Custom Test, or keep the last counterexample")
command("DeleteTest", 0, "delete a Custom Test")
command("Editorial", 0, "open the editorial one hint at a time, or all of it with !",
  function(verd) verd.editorial(true) end)
command("Mark", "?", "mark the Problem solved, or clear the mark")
command("Snippet", "?", "insert a library snippet")
command("Template", "?", "start new Solutions from this one, or undo or reset that")
command("Sync", 0, "fetch your Submissions")
command("Pair", 0, "connect the browser companion for auto submit")
command("Submit", 0, "confirm a Submission of the current Solution")
command("Results", 0, "show the latest output")
command("Stop", 0, "stop waiting for the current job")
command("Doctor", 0, "check the CLI and toolchain")

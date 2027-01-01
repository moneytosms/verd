-- Result data goes into a scratch buffer as text, never through an Ex command.
local M = {}

local function block(lines, title, value)
  table.insert(lines, title)
  local raw = (value or ""):gsub("\n$", "")
  for line in vim.gsplit(raw == "" and "(empty)" or raw, "\n", { plain = true }) do
    table.insert(lines, "  " .. line)
  end
end

function M.test(result, quickfix)
  local lines = {
    ("%s  %s  %d/%d passed%s"):format(result.id, result.verdict, result.passed, result.total,
      result.cached and "  (cached build)" or ""),
    result.path,
  }
  if result.truncated then table.insert(lines, "Output preview truncated by Verd.") end
  if (result.compile_error or "") ~= "" then
    block(lines, "Compiler", result.compile_error)
  end
  for _, test in ipairs(result.tests or {}) do
    local name = ("%s  %s  %d ms  %.1f MB"):format(test.verdict, test.name, test.time_ms or 0, test.memory_mb or 0)
    table.insert(lines, "")
    table.insert(lines, name)
    if test.verdict ~= "AC" then
      if (test.detail or "") ~= "" then block(lines, "Detail", test.detail) end
      if (test.hint or "") ~= "" then block(lines, "Hint", test.hint) end
      block(lines, "Input", test.input)
      block(lines, "Expected", test.expected)
      block(lines, "Actual", test.actual)
    end
    if (test.stderr or "") ~= "" then block(lines, "Stderr", test.stderr) end
  end

  if quickfix then
    local items = {}
    for _, d in ipairs(result.diagnostics or {}) do
      table.insert(items, {
        filename = (d.file or "") ~= "" and d.file or result.path,
        lnum = d.line, col = d.column or 1, text = d.message,
        type = ({ warning = "W", note = "I" })[d.severity] or "E",
      })
    end
    -- Never clear another tool's active list on a successful build.
    local ours = vim.fn.getqflist({ title = 1 }).title == "verd.nvim"
    if #items > 0 or ours then
      vim.fn.setqflist({}, ours and "r" or " ", { title = "verd.nvim", items = items })
    end
    if #items > 0 then table.insert(lines, "Use :copen or :cnext for compiler diagnostics.") end
  end
  return lines
end

function M.stress(result)
  local lines = { ({
    limit = "No difference found",
    mismatch = "Counterexample: the answers differ",
    ["solution-re"] = "Counterexample: the Solution crashed",
    ["solution-tle"] = "Counterexample: the Solution ran out of time",
    error = "A helper failed",
  })[result.kind] or result.kind }
  table.insert(lines, ("%d inputs in %.1f s"):format(result.iterations or 0, (result.time_ms or 0) / 1000))
  if (result.detail or "") ~= "" then block(lines, "Detail", result.detail) end
  if result.kind ~= "limit" and result.kind ~= "error" then
    block(lines, "Input", result.input)
    if result.kind == "mismatch" then
      block(lines, "Expected", result.expected)
      block(lines, "Actual", result.actual)
    end
    table.insert(lines, "Use :VerdAddTest in the Solution to keep this as a Custom Test.")
  end
  return lines
end

function M.big(result)
  if result.status == "unclear" then
    return { "Verd could not work out a large input for this Problem.", "Check the limits by hand." }
  end
  return {
    (result.status == "slow" and "Too slow" or "Fast enough") .. " on the largest input Verd could make",
    ("%d ms of %d ms  (%s = %d). The answer was not checked."):format(result.time_ms, result.limit_ms, result.name, result.n),
  }
end

function M.problem(result)
  local lines = { result.id .. "  " .. result.name, result.url or "", "" }
  vim.list_extend(lines, vim.split(result.statement or "", "\n", { plain = true }))
  for i, sample in ipairs(result.samples or {}) do
    table.insert(lines, "")
    block(lines, "Sample " .. i .. "  Input", sample.input)
    block(lines, "Output", sample.output)
  end
  return lines
end

function M.replay(result)
  local lines = { result.id .. "  " .. result.verdict .. "  " .. result.name, result.path }
  if result.truncated then table.insert(lines, "Output preview truncated by Verd.") end
  block(lines, "Input", result.input)
  block(lines, "Expected", result.expected)
  block(lines, "Actual", result.actual)
  if (result.stderr or "") ~= "" then block(lines, "Stderr", result.stderr) end
  return lines
end

function M.doctor(result)
  local lines = { result.healthy and "Verd is ready" or "Verd needs attention" }
  for _, check in ipairs(result.checks or {}) do
    table.insert(lines, ("[%s] %s: %s"):format(check.level, check.name, check.detail))
  end
  return lines
end

-- A duration in seconds as h:mm:ss.
function M.clock(s)
  s = math.max(0, math.floor(s + 0.5))
  return ("%d:%02d:%02d"):format(math.floor(s / 3600), math.floor(s / 60) % 60, s % 60)
end

-- skew is verd's clock less ours, in seconds.
function M.left(session, skew)
  local now = os.time() + (skew or 0)
  if now < session.start then return "starts in " .. M.clock(session.start - now) end
  local stop = session["end"] or 0
  if stop == 0 then return M.clock(now - session.start) .. " so far" end
  if now >= stop then return "time is up" end
  return M.clock(stop - now) .. " left"
end

function M.contest(s, skew)
  if not s.active and not s.mode then
    return { "No contest or round is running.", "Use :VerdContest or :VerdRound to start one." }
  end
  local lines = { s.name, ("%s  %s  %s"):format(s.mode, s.active and M.left(s, skew) or "ended", s.score or ""), "" }
  for _, p in ipairs(s.problems or {}) do
    local mark = ({ solved = "✓", attempted = "✗" })[p.status] or "·"
    table.insert(lines, ("%s %-3s %-10s %-10s %s"):format(mark, p.label, p.id, p.result, p.name))
  end
  local standing = s.standing
  if standing and standing.found then
    vim.list_extend(lines, { "", ("Rank %d of %d"):format(standing.rank, standing.total) })
    for _, r in ipairs(standing.rows or {}) do
      table.insert(lines, ("%s%6d  %-24s %g"):format(r.rank == standing.rank and ">" or " ", r.rank, r.handle, r.points))
    end
  end
  if (s.note or "") ~= "" then vim.list_extend(lines, { "", "Not refreshed: " .. s.note }) end
  if (s.report or "") ~= "" then vim.list_extend(lines, { "", "Report: " .. s.report }) end
  return lines
end

local panel
function M.visible()
  return panel and vim.api.nvim_buf_is_valid(panel) and vim.fn.bufwinid(panel) ~= -1
end

function M.show(lines, height)
  if not panel or not vim.api.nvim_buf_is_valid(panel) then
    panel = vim.api.nvim_create_buf(false, true)
    vim.bo[panel].bufhidden = "hide"
    vim.bo[panel].modeline = false
    vim.bo[panel].filetype = "verd"
    vim.keymap.set("n", "q", "<cmd>close<cr>", { buffer = panel, silent = true, desc = "Close Verd output" })
  end
  vim.bo[panel].modifiable = true
  vim.api.nvim_buf_set_lines(panel, 0, -1, false, lines)
  vim.bo[panel].modifiable = false
  local win = vim.fn.bufwinid(panel)
  if win == -1 then
    win = vim.api.nvim_open_win(panel, false, { split = "below", height = height })
    vim.wo[win].number = false
    vim.wo[win].relativenumber = false
    vim.wo[win].wrap = true
    vim.wo[win].linebreak = true
    vim.wo[win].winfixheight = true
  end
  vim.api.nvim_win_set_cursor(win, { 1, 0 })
end

return M

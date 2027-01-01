// Runs the verd program. Arguments are always an array and never reach a shell.
const { spawn } = require("node:child_process");

class VerdError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

// start returns {done, stop}. done resolves to {code, text}; live gets all
// output so far each time more arrives.
function start(bin, args, { stdin, live, cwd } = {}) {
  let text = "",
    errors = "",
    stopped = false;
  const child = spawn(bin, args, { cwd, stdio: ["pipe", "pipe", "pipe"] });
  const done = new Promise((resolve, reject) => {
    child.on("error", (err) =>
      reject(
        err.code === "ENOENT"
          ? new VerdError("Cannot find " + bin + ".", "missing")
          : err,
      ),
    );
    child.stdout.setEncoding("utf8").on("data", (s) => {
      text += s;
      if (!stopped) live?.(text.trim());
    });
    child.stderr.setEncoding("utf8").on("data", (s) => (errors += s));
    child.on("close", (code) =>
      stopped
        ? reject(new VerdError("Stopped.", "stopped"))
        : resolve({ code: code ?? 2, text: text.trim(), errors: errors.trim() }),
    );
  });
  child.stdin.on("error", () => {}); // It may exit without reading.
  child.stdin.end(stdin || "");
  return {
    done,
    stop() {
      stopped = true;
      child.kill("SIGINT");
    },
  };
}

// result unwraps one API v1 response.
function result({ text, errors }) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {}
  if (data?.schema_version !== 1)
    throw new VerdError("Update verd: run verd update. " + errors, "protocol");
  if (!data.ok || data.result === undefined)
    throw new VerdError(data.error?.message || "Request failed.", data.error?.code);
  return data.result;
}

module.exports = { start, result, VerdError };

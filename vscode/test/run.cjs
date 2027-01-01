// Runs suite.cjs inside a real VS Code, with the real verd CLI in a temporary
// home. Offline: the only submit goes to a stand-in program.
//   VERD_BIN=/abs/verd VSCODE_BIN=/abs/code node vscode/test/run.cjs
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const { VERD_BIN, VSCODE_BIN } = process.env;
if (!path.isAbsolute(VERD_BIN || "") || !path.isAbsolute(VSCODE_BIN || ""))
  throw Error("Set VERD_BIN and VSCODE_BIN to absolute paths.");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "verd code "));
const env = { ...process.env, VERD_TEST_DIR: dir };
delete env.ELECTRON_RUN_AS_NODE;
for (const k of ["HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "XDG_CACHE_HOME", "XDG_RUNTIME_DIR"])
  env[k] = dir;
try {
  const { status, error } = spawnSync(
    VSCODE_BIN,
    [
      "--extensionDevelopmentPath=" + path.dirname(__dirname),
      "--extensionTestsPath=" + path.join(__dirname, "suite.cjs"),
      "--user-data-dir=" + path.join(dir, "u"),
      "--extensions-dir=" + path.join(dir, "x"),
      "--disable-workspace-trust",
      // A throwaway home has no macOS keychain, and asking for one opens a dialog that waits forever.
      "--use-mock-keychain",
      "--use-inmemory-secretstorage",
      "--disable-updates",
      "--disable-gpu",
      "--no-sandbox",
      "--skip-welcome",
      "--skip-release-notes",
    ],
    { env, stdio: "inherit", timeout: 110000, killSignal: "SIGKILL" },
  );
  if (error) console.error(error.message);
  process.exitCode = status ?? 1;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}

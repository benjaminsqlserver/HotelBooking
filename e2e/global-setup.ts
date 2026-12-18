import { execFileSync } from "node:child_process";
import path from "node:path";

/** Reset the demo database so every run starts from the same data. */
export default function globalSetup() {
  const backend = path.resolve(__dirname, "../backend");
  const python = path.join(backend, ".venv", process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  execFileSync(python, ["manage.py", "seed", "--reset"], { cwd: backend, stdio: "inherit" });
}

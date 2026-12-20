// Sobe o app em modo de teste (dados em memória) em qualquer sistema, inclusive Windows.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
const next = createRequire(import.meta.url).resolve("next/dist/bin/next");
const env = { ...process.env, DATA_BACKEND: "memory", SESSION_SECRET: "dev-secret-dev-secret-dev-secret-123" };
spawn(process.execPath, [next, "dev"], { stdio: "inherit", env }).on("exit", (c) => process.exit(c ?? 0));

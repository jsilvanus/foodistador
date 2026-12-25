import readline from "node:readline";
import { pathToFileURL } from "node:url";
import { createJsonRpcHandlers } from "./server.js";

export * from "./server.js";

export function startStdioServer(): void {
  const handlers = createJsonRpcHandlers();
  const input = readline.createInterface({
    input: process.stdin,
    terminal: false,
  });

  input.on("line", async (line) => {
    if (!line.trim()) return;
    try {
      const request = JSON.parse(line) as Parameters<typeof handlers.handle>[0];
      const response = await handlers.handle(request);
      if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
    } catch (error) {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    }
  });
}

const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) startStdioServer();

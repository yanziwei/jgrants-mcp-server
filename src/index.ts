import * as dotenv from "dotenv";
dotenv.config();

import { FastMCP } from "fastmcp";
import { registerPing } from "./tools/ping.js";
import { registerSearchSubsidies } from "./tools/searchSubsidies.js";
import { registerGetSubsidyDetail } from "./tools/getSubsidyDetail.js";
import { registerGetSubsidyOverview } from "./tools/getSubsidyOverview.js";
import { registerGetFileContent } from "./tools/getFileContent.js";
import { registerPrompts } from "./prompts/index.js";
import { registerResources } from "./resources/index.js";

const server = new FastMCP({
  name: "jgrants-mcp-server",
  version: "2.0.0",
});

// ツール登録
registerPing(server);
registerSearchSubsidies(server);
registerGetSubsidyDetail(server);
registerGetSubsidyOverview(server);
registerGetFileContent(server);

// Prompts 登録
registerPrompts(server);

// Resources 登録
registerResources(server);

// CLI引数パース
function parseArgs(): { host: string; port: number } {
  const args = process.argv.slice(2);
  let host = "127.0.0.1";
  let port = 8000;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--host" && args[i + 1]) {
      host = args[i + 1];
      i++;
    } else if (args[i] === "--port" && args[i + 1]) {
      port = parseInt(args[i + 1], 10);
      i++;
    }
  }
  return { host, port };
}

const { host, port } = parseArgs();

console.info(`jGrants MCP Server starting on http://${host}:${port}/mcp`);

server.start({
  transportType: "httpStream",
  httpStream: { endpoint: "/mcp", host, port },
});

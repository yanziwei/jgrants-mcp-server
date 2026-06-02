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

console.error("jGrants MCP Server starting (stdio mode)");

server.start({ transportType: "stdio" });

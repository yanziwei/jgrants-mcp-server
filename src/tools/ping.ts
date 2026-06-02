import { FastMCP } from "fastmcp";
import { z } from "zod";

export function registerPing(server: FastMCP): void {
  server.addTool({
    name: "ping",
    description: `サーバーの応答を確認するためのユーティリティ。
MCP仕様に従い、サーバーの状態を返します。

必須パラメータ
- なし`,
    parameters: z.object({}),
    execute: async () => {
      return JSON.stringify({
        status: "ok",
        server: "jGrants MCP Server",
        version: "2.0.0",
        timestamp: new Date().toISOString(),
      });
    },
  });
}

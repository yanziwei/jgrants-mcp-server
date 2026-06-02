/**
 * jGrants MCP Server 統合テスト（TypeScript版）
 * Python版 tests/test_core.py と同等のテストを実施する。
 *
 * 実行前にサーバーを起動しておくこと:
 *   npm start  または  npm run dev
 *
 * 環境変数 MCP_SERVER_URL でサーバーURLを切り替え可能（デフォルト: http://localhost:8000/mcp）
 */

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

async function testServer(): Promise<boolean> {
  const serverUrl = process.env.MCP_SERVER_URL ?? "http://localhost:8000/mcp";

  console.log(`\n${"=".repeat(60)}`);
  console.log("jGrants MCP Server Test (TypeScript)");
  console.log(`Server: ${serverUrl}`);
  console.log(`Time: ${new Date().toISOString()}`);
  console.log("=".repeat(60));

  const client = new Client({ name: "test-client", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(new URL(serverUrl));

  try {
    await client.connect(transport);

    // 1. Tools テスト
    console.log("\n[Tools]");
    const toolsResult = await client.listTools();
    console.log(`✅ ${toolsResult.tools.length} tools found`);

    const toolNames = toolsResult.tools.map((t) => t.name);
    const expectedTools = ["ping", "search_subsidies", "get_subsidy_detail", "get_subsidy_overview", "get_file_content"];
    for (const expected of expectedTools) {
      if (!toolNames.includes(expected)) {
        throw new Error(`Missing tool: ${expected}`);
      }
    }
    console.log(`✅ All expected tools present: ${expectedTools.join(", ")}`);

    // search_subsidies 実行
    await client.callTool({ name: "search_subsidies", arguments: { keyword: "IT" } });
    console.log("✅ search_subsidies executed");

    // ping 実行
    const pingResult = await client.callTool({ name: "ping", arguments: {} });
    console.log(`✅ ping executed: ${JSON.stringify(pingResult.content)}`);

    // 2. Resources テスト
    console.log("\n[Resources]");
    const resourcesResult = await client.listResources();
    console.log(`✅ ${resourcesResult.resources.length} resources found`);

    if (resourcesResult.resources.length > 0) {
      await client.readResource({ uri: "jgrants://guidelines" });
      console.log("✅ resource read successful");
    }

    // 3. Prompts テスト
    console.log("\n[Prompts]");
    const promptsResult = await client.listPrompts();
    console.log(`✅ ${promptsResult.prompts.length} prompts found`);

    if (promptsResult.prompts.length > 0) {
      await client.getPrompt({ name: "subsidy_search_guide", arguments: {} });
      console.log("✅ prompt retrieved");
    }

    console.log(`\n${"=".repeat(60)}`);
    console.log("✅ ALL TESTS PASSED");
    console.log("=".repeat(60) + "\n");
    return true;
  } catch (e) {
    console.error(`\n❌ Test failed: ${e}`);
    return false;
  } finally {
    await client.close();
  }
}

testServer().then((success) => {
  process.exit(success ? 0 : 1);
});

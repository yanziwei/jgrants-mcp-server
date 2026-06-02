import { FastMCP } from "fastmcp";
import { z } from "zod";
import { FILES_DIR, safePath } from "../lib/fileManager.js";
import { toMarkdown } from "../lib/fileConverter.js";
import * as fs from "fs/promises";
import * as path from "path";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const mime = require("mime-types") as { lookup: (filename: string) => string | false };

export function registerGetFileContent(server: FastMCP): void {
  server.addTool({
    name: "get_file_content",
    description: `保存されたファイルの内容を取得（Markdown形式またはBASE64形式）

補助金詳細取得時に保存されたファイルをMCP経由で取得します。

パラメータ:
- subsidy_id: 補助金ID
- filename: ファイル名
- return_format: "markdown" (デフォルト) または "base64"

使用例:
1. get_subsidy_detail で補助金詳細を取得
2. files フィールドから必要なファイル名を確認
3. このツールでファイル内容を取得`,
    parameters: z.object({
      subsidy_id: z.string().describe("補助金ID"),
      filename: z.string().describe("ファイル名"),
      return_format: z
        .enum(["markdown", "base64"])
        .default("markdown")
        .describe("返却形式（markdown または base64）"),
    }),
    execute: async (args) => {
      try {
        console.info(
          `get_file_content called with subsidy_id=${args.subsidy_id}, filename=${args.filename}, return_format=${args.return_format}`
        );

        let filePath: string;
        try {
          filePath = safePath(FILES_DIR, args.subsidy_id, args.filename);
        } catch {
          return JSON.stringify({ error: `不正なパスです: ${args.subsidy_id}/${args.filename}` });
        }

        try {
          await fs.access(filePath);
        } catch {
          return JSON.stringify({ error: `ファイルが見つかりません: ${args.subsidy_id}/${args.filename}` });
        }

        const mimeType = mime.lookup(args.filename) || "application/octet-stream";
        const stat = await fs.stat(filePath);
        const fileSize = stat.size;

        if (args.return_format === "markdown") {
          const markdown = await toMarkdown(filePath);
          if (markdown) {
            const ext = path.extname(args.filename).replace(".", "");
            return JSON.stringify({
              filename: args.filename,
              content_markdown: markdown,
              mime_type: mimeType,
              size_bytes: fileSize,
              extraction_method: `converted_${ext}`,
            });
          }
          // フォールバック: BASE64
        }

        // BASE64 返却
        const content = await fs.readFile(filePath);
        const contentBase64 = content.toString("base64");

        return JSON.stringify({
          filename: args.filename,
          content_base64: contentBase64,
          mime_type: mimeType,
          size_bytes: content.length,
          data_uri:
            content.length > 75
              ? `data:${mimeType};base64,${contentBase64.substring(0, 100)}...`
              : `data:${mimeType};base64,${contentBase64}`,
        });
      } catch (e) {
        console.error(`get_file_content error: ${e}`);
        return JSON.stringify({ error: `ファイル読み込みエラー: ${String(e)}` });
      }
    },
  });
}

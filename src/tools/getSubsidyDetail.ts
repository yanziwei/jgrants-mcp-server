import { FastMCP } from "fastmcp";
import { z } from "zod";
import { getJson, API_BASE_URL } from "../lib/httpClient.js";
import { FILES_DIR, safePath, sanitizeFilename, ensureDir } from "../lib/fileManager.js";
import * as fs from "fs/promises";
import * as path from "path";

const FILE_TYPE_NAMES: Record<string, string> = {
  application_guidelines: "申請ガイドライン",
  outline_of_grant: "補助金概要",
  application_form: "申請書",
};

function determineStatus(acceptanceEndDatetime: string | undefined): "受付中" | "受付終了" {
  if (!acceptanceEndDatetime) return "受付終了";
  try {
    const endDt = new Date(acceptanceEndDatetime);
    return endDt >= new Date() ? "受付中" : "受付終了";
  } catch {
    return "受付中";
  }
}

export function registerGetSubsidyDetail(server: FastMCP): void {
  server.addTool({
    name: "get_subsidy_detail",
    description: `補助金の詳細情報を取得し、添付ファイルを自動的にダウンロードします。

このツールは jGrants 公開APIの "補助金詳細" をラップしています。
- ベースURL: https://api.jgrants-portal.go.jp/exp/v1/public
- エンドポイント: GET /subsidies/id/{subsidy_id}

機能詳細:
- APIから取得したBASE64エンコードされたファイルを自動的にデコード
- ローカルファイルシステムに保存（FILES_DIR/{subsidy_id}/以下）
- file://形式のURLを生成してMCPクライアントに返却

注意事項:
- 出典表示: 本ツールで取得した情報を利用・公開する際は「Jグランツ（jGrants）からの出典」である旨を明記してください

必須パラメータ:
- subsidy_id: 取得対象の補助金ID（非空の文字列）`,
    parameters: z.object({
      subsidy_id: z.string().describe("補助金ID（例: a0WJ200000CDR9HMAX）"),
    }),
    execute: async (args) => {
      const subsidyId = args.subsidy_id.trim();
      if (!subsidyId) {
        return JSON.stringify({ error: "subsidy_id は非空の文字列で指定してください" });
      }

      const url = `${API_BASE_URL}/subsidies/id/${subsidyId}`;
      const data = await getJson(url);

      if ("error" in data) {
        const errMsg = String(data["error"]);
        if (errMsg.includes("HTTPエラー: 404")) {
          return JSON.stringify({ error: `補助金ID '${subsidyId}' が見つかりません` });
        }
        return JSON.stringify(data);
      }

      let subsidy: Record<string, unknown>;
      const result = data["result"];
      if (Array.isArray(result) && result.length > 0) {
        subsidy = result[0] as Record<string, unknown>;
      } else if (result && typeof result === "object") {
        subsidy = result as Record<string, unknown>;
      } else {
        return JSON.stringify({ error: "予期しないレスポンス形式" });
      }

      const status = determineStatus(subsidy["acceptance_end_datetime"] as string | undefined);

      const formattedResult: Record<string, unknown> = {
        id: subsidy["id"] ?? subsidyId,
        title: subsidy["title"] ?? "",
        description: subsidy["detail"] ?? subsidy["description"] ?? "",
        subsidy_max_limit: subsidy["subsidy_max_limit"] ?? null,
        acceptance_start: subsidy["acceptance_start_datetime"] ?? null,
        acceptance_end: subsidy["acceptance_end_datetime"] ?? null,
        target: {
          area: subsidy["target_area_search"] ?? null,
          industry: subsidy["target_industry"] ?? null,
          employees: subsidy["target_number_of_employees"] ?? null,
          purpose: subsidy["use_purpose"] ?? null,
        },
        application_url: subsidy["inquiry_url"] ?? null,
        last_updated: subsidy["update_datetime"] ?? null,
        status,
      };

      // ファイル保存
      const filesData: Record<string, unknown[]> = {
        application_guidelines: (subsidy["application_guidelines"] as unknown[]) ?? [],
        outline_of_grant: (subsidy["outline_of_grant"] as unknown[]) ?? [],
        application_form: (subsidy["application_form"] as unknown[]) ?? [],
      };

      const subsidyDir = safePath(FILES_DIR, subsidyId);
      await ensureDir(subsidyDir);

      const savedFiles: Record<string, unknown[]> = {};
      const debugFiles = !["0", "false", "False", ""].includes(process.env.JGRANTS_DEBUG_FILES ?? "0");

      for (const [fileType, fileList] of Object.entries(filesData)) {
        if (!Array.isArray(fileList) || fileList.length === 0) continue;
        savedFiles[fileType] = [];
        const baseName = FILE_TYPE_NAMES[fileType] ?? fileType;

        for (let idx = 0; idx < fileList.length; idx++) {
          const fileData = fileList[idx];
          if (typeof fileData !== "object" || fileData === null) continue;
          const fd = fileData as Record<string, unknown>;

          const fileName = String(fd["name"] ?? fd["file_name"] ?? `${baseName}_${idx + 1}.pdf`);
          const fileBase64 = String(fd["data"] ?? fd["file_data"] ?? "");

          if (debugFiles) {
            console.debug(`file_name=${fileName}, file_base64 length=${fileBase64.length}`);
          }

          if (!fileBase64.trim()) continue;

          try {
            const fileContent = Buffer.from(fileBase64.trim(), "base64");
            if (fileContent.length === 0) throw new Error("デコード後のファイルが空です");

            const safeFileName = sanitizeFilename(fileName);
            const filePath = path.join(subsidyDir, safeFileName);
            await fs.writeFile(filePath, fileContent);

            savedFiles[fileType].push({
              name: safeFileName,
              original_name: fileName,
              size: fileContent.length,
              mcp_access: {
                tool: "get_file_content",
                params: { subsidy_id: subsidyId, filename: safeFileName },
                description: "このファイルにアクセスするには get_file_content ツールを使用してください",
              },
            });
          } catch (e) {
            savedFiles[fileType].push({
              name: fileName,
              error: `保存失敗 (${fileName}): ${String(e)}`,
            });
          }
        }
      }

      formattedResult["files"] = savedFiles;
      formattedResult["save_directory"] = subsidyDir;

      return JSON.stringify(formattedResult);
    },
  });
}

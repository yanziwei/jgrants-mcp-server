import * as fs from "fs/promises";
import * as path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

/** ファイルを Markdown に変換する。失敗時は null を返す。 */
export async function toMarkdown(filePath: string): Promise<string | null> {
  const ext = path.extname(filePath).toLowerCase();

  switch (ext) {
    case ".pdf":
      return convertPdf(filePath);
    case ".docx":
    case ".doc":
      return convertDocx(filePath);
    case ".xlsx":
    case ".xls":
      return convertXlsx(filePath);
    case ".txt":
    case ".csv":
    case ".md":
      return convertText(filePath);
    case ".pptx":
    case ".ppt":
    case ".zip":
      return convertViaPython(filePath);
    default:
      return null;
  }
}

async function convertPdf(filePath: string): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse") as (
      data: Buffer,
      options?: Record<string, unknown>
    ) => Promise<{ text: string }>;
    const data = await fs.readFile(filePath);
    const result = await pdfParse(data);
    const text = result.text?.trim();
    return text || null;
  } catch (e) {
    console.error(`PDF変換エラー: ${e}`);
    return null;
  }
}

async function convertDocx(filePath: string): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require("mammoth") as {
      extractRawText: (opts: { path: string }) => Promise<{ value: string }>;
    };
    const result = await mammoth.extractRawText({ path: filePath });
    const text = result.value?.trim();
    return text || null;
  } catch (e) {
    console.error(`DOCX変換エラー: ${e}`);
    return null;
  }
}

async function convertXlsx(filePath: string): Promise<string | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const XLSX = require("xlsx") as {
      readFile: (path: string) => {
        SheetNames: string[];
        Sheets: Record<string, unknown>;
      };
      utils: {
        sheet_to_csv: (sheet: unknown) => string;
      };
    };
    const wb = XLSX.readFile(filePath);
    const parts: string[] = [];
    for (const sheetName of wb.SheetNames) {
      const csv = XLSX.utils.sheet_to_csv(wb.Sheets[sheetName]);
      if (csv.trim()) {
        parts.push(`## ${sheetName}\n\n${csv}`);
      }
    }
    return parts.length > 0 ? parts.join("\n\n---\n\n") : null;
  } catch (e) {
    console.error(`XLSX変換エラー: ${e}`);
    return null;
  }
}

async function convertText(filePath: string): Promise<string | null> {
  try {
    const text = await fs.readFile(filePath, "utf-8");
    return text.trim() || null;
  } catch (e) {
    console.error(`テキスト読み込みエラー: ${e}`);
    return null;
  }
}

async function convertViaPython(filePath: string): Promise<string | null> {
  try {
    const scriptPath = path.resolve(__dirname, "../../scripts/convert.py");
    const { stdout } = await execFileAsync("python3", [scriptPath, filePath], {
      timeout: 60_000,
      maxBuffer: 10 * 1024 * 1024, // 10MB
    });
    return stdout.trim() || null;
  } catch (e) {
    // python3 が失敗したら python を試す
    try {
      const scriptPath = path.resolve(__dirname, "../../scripts/convert.py");
      const { stdout } = await execFileAsync("python", [scriptPath, filePath], {
        timeout: 60_000,
        maxBuffer: 10 * 1024 * 1024,
      });
      return stdout.trim() || null;
    } catch (e2) {
      console.error(`Python変換エラー: ${e2}`);
      return null;
    }
  }
}

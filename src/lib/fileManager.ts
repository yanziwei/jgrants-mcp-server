import * as fs from "fs/promises";
import * as path from "path";

export const FILES_DIR = path.resolve(process.env.JGRANTS_FILES_DIR ?? "tmp");

/** base 配下に収まることを保証してパスを返す。パストラバーサル対策。 */
export function safePath(base: string, ...parts: string[]): string {
  const resolved = path.resolve(base, ...parts);
  if (!resolved.startsWith(path.resolve(base) + path.sep) && resolved !== path.resolve(base)) {
    throw new Error("不正なパスです");
  }
  return resolved;
}

/** ファイル名の危険な文字を除去（日本語を保持） */
export function sanitizeFilename(name: string): string {
  // Windows で使えない文字: < > : " | ? * \ /
  let safe = name.replace(/[<>:"|?*\\/]/g, "_");
  safe = safe.replace(/ /g, "_");
  if (!safe || safe === "_") {
    safe = "file.pdf";
  }
  return safe;
}

export async function ensureDir(dirPath: string): Promise<void> {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function saveFile(
  subsidyId: string,
  filename: string,
  data: Buffer
): Promise<string> {
  const dir = safePath(FILES_DIR, subsidyId);
  await ensureDir(dir);
  const filePath = safePath(FILES_DIR, subsidyId, filename);
  await fs.writeFile(filePath, data);
  return filePath;
}

export async function readFile(
  subsidyId: string,
  filename: string
): Promise<Buffer> {
  const filePath = safePath(FILES_DIR, subsidyId, filename);
  return fs.readFile(filePath);
}

export async function fileExists(
  subsidyId: string,
  filename: string
): Promise<boolean> {
  try {
    const filePath = safePath(FILES_DIR, subsidyId, filename);
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function getFileSize(filePath: string): Promise<number> {
  const stat = await fs.stat(filePath);
  return stat.size;
}

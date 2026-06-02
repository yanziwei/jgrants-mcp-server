import { describe, it, expect } from "vitest";
import * as path from "path";
import { safePath, sanitizeFilename } from "../../src/lib/fileManager.js";

const BASE = path.resolve("/tmp/test-base");

describe("safePath", () => {
  it("正常なパスを返す", () => {
    const result = safePath(BASE, "subsidy123", "file.pdf");
    expect(result).toBe(path.join(BASE, "subsidy123", "file.pdf"));
  });

  it("パストラバーサルを検出してエラーをスロー", () => {
    expect(() => safePath(BASE, "../outside", "file.pdf")).toThrow("不正なパスです");
  });

  it("深いパストラバーサルを検出してエラーをスロー", () => {
    expect(() => safePath(BASE, "subsidy/../../../etc/passwd")).toThrow("不正なパスです");
  });

  it("ベースディレクトリ自体はエラーにならない", () => {
    // ベース直下のファイルは許可される
    const result = safePath(BASE, "file.pdf");
    expect(result).toBe(path.join(BASE, "file.pdf"));
  });
});

describe("sanitizeFilename", () => {
  it("危険な文字を _ に置換する", () => {
    expect(sanitizeFilename('file<>:"|?*.pdf')).toBe("file_______.pdf");
  });

  it("バックスラッシュとスラッシュを _ に置換する", () => {
    expect(sanitizeFilename("path\\to/file.pdf")).toBe("path_to_file.pdf");
  });

  it("スペースを _ に置換する", () => {
    expect(sanitizeFilename("my file name.pdf")).toBe("my_file_name.pdf");
  });

  it("日本語ファイル名はそのまま保持する", () => {
    expect(sanitizeFilename("公募要領_令和6年度.pdf")).toBe("公募要領_令和6年度.pdf");
  });

  it("空のファイル名はデフォルト値を返す", () => {
    expect(sanitizeFilename("")).toBe("file.pdf");
  });

  it("_ だけになった場合もデフォルト値を返す", () => {
    expect(sanitizeFilename("_")).toBe("file.pdf");
  });
});

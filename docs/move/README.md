# 移行不可・制限事項ドキュメント

Python から TypeScript への移行において、一部コンポーネントで対応ライブラリが存在しないか、
動作差異が生じる可能性があります。本ドキュメントにその理由と対応方法を記載します。

---

## 1. PPTX / PPT ファイルの Markdown 変換

### 状況
Python では `markitdown` ライブラリが PPTX / PPT を直接 Markdown に変換できる。
TypeScript / Node.js には同等の OSS ライブラリが存在しない。

### 理由
- `officegen` は書き込みのみ対応（読み取り不可）
- `node-pptx` はメンテナンス停止状態
- `libreoffice` による変換はランタイム依存が重い

### 対応方法
`scripts/convert.py` を `child_process.execFile` 経由で呼び出し、
Python 環境の `markitdown` を使用して変換する。

**必要条件:**
- Python 3.11+ がパス上に存在すること（`python3` または `python` コマンド）
- `pip install markitdown` がインストール済みであること

**動作フロー:**
```
TypeScript (getFileContent)
  → child_process.execFile('python3', ['scripts/convert.py', filePath])
  → markitdown で変換
  → stdout に Markdown を出力
  → TypeScript 側で受け取り返却
```

Python 環境がない場合、または変換に失敗した場合は BASE64 形式にフォールバックする。

---

## 2. ZIP ファイルの Markdown 変換

### 状況
Python の `markitdown` は ZIP ファイル内の各ファイルを再帰的に変換する機能を持つ。
TypeScript では `jszip` で ZIP を展開できるが、各ファイルの変換ロジックが複雑になる。

### 対応方法
PPTX と同様に `scripts/convert.py`（markitdown）を使用する。

---

## 3. `mime-types` パッケージの追加が必要

### 状況
Python の `mimetypes` 標準ライブラリと同等の機能として `mime-types` npm パッケージを使用する。

### 対応方法
`package.json` の dependencies に `mime-types` と `@types/mime-types` を追加すること。

```bash
npm install mime-types
npm install --save-dev @types/mime-types
```

---

## 4. `pdf-parse` の型定義

### 状況
`pdf-parse` パッケージは型定義が不完全な場合がある。

### 対応方法
`@types/pdf-parse` パッケージを devDependencies に追加しているが、
存在しない場合は以下の型宣言ファイルを作成すること：

```typescript
// src/types/pdf-parse.d.ts
declare module 'pdf-parse' {
  function pdfParse(buffer: Buffer): Promise<{ text: string; numpages: number }>;
  export = pdfParse;
}
```

---

## 5. ~~FastMCP TypeScript の `httpStream` でのホストバインド不可~~ (解決済み)

fastmcp v4.x では `httpStream` に `host` フィールドが追加されており、`--host 0.0.0.0` 相当の設定が可能。
`src/index.ts` で `httpStream: { endpoint: "/mcp", host, port }` として設定済み。

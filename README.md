# Jグランツ MCP Server

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5%2B-blue.svg)](https://www.typescriptlang.org/)
[![FastMCP](https://img.shields.io/badge/FastMCP-npm-green.svg)](https://github.com/punkpeye/fastmcp)

デジタル庁が運用する補助金電子申請システム「**Jグランツ**」の公開APIをModel Context Protocol（MCP）サーバーとして実装。FastMCPフレームワーク（TypeScript）を使用し、LLMから自然言語で補助金検索・詳細取得が可能です。


## 特徴

- **リモート対応**: Streamable-HTTP経由でリモート接続可能
- **高度な検索機能**: キーワード、業種、従業員数、地域での絞り込み
- **統計分析**: 補助金の統計情報を自動集計（締切期間別、金額規模別）
- **ファイルダウンロード**: 募集要項や申請書類の自動ダウンロード・保存
- **添付資料アクセス**: PDFなどの添付資料をMarkdown/BASE64形式で取得可能
- **LLM統合**: 自然言語での補助金検索と詳細取得
- **ファイル変換**: PDF、Word、Excel など多様な形式をMarkdownに変換
- **Prompts/Resources**: LLM向けのガイドとリソースを提供

## 動作確認環境

- **Claude Desktop**: v0.7.10以上
- **Node.js**: 18以上
- **TypeScript**: 5.5以上

## クイックスタート

### 前提条件

- Node.js 18以上
- npm

### 環境セットアップ

```bash
# リポジトリのクローン
git clone https://github.com/digital-go-jp/jgrants-mcp-server.git
cd jgrants-mcp-server

# 依存パッケージのインストール
npm install

# TypeScript のビルド
npm run build
```

### 環境変数（オプション）

必要に応じて以下の環境変数を設定できます：

| 環境変数 | デフォルト値 | 説明 |
|---------|------------|------|
| `JGRANTS_FILES_DIR` | `./tmp` | 添付ファイル保存ディレクトリ |
| `API_BASE_URL` | `https://api.jgrants-portal.go.jp/exp/v1/public` | JグランツAPIエンドポイント |

設定例：
```bash
export JGRANTS_FILES_DIR=/tmp/jgrants_files
```

## サーバー起動

```bash
# HTTPサーバーを起動（デフォルト: localhost:8000）
npm start

# ポートを指定
node dist/index.js --port 8080
```

### 開発モード（ビルド不要）

```bash
npm run dev
```

サーバー起動後、以下のエンドポイントが利用可能になります：
- **MCP エンドポイント**: `http://localhost:8000/mcp` もしくは `http://127.0.0.1:8000/mcp`
- **トランスポート**: Streamable-HTTP

## Claude Desktop との連携

Claude Desktop は stdio 接続のみサポートするため、FastMCP CLIをHTTPプロキシとして使用します。
この方法はResources、Prompts、Toolsのすべての機能をサポートします。

1. **MCP Server を起動**:
   ```bash
   npm start
   ```

2. **Claude Desktop 設定ファイルを編集**:

   **macOS**: `~/Library/Application Support/Claude/claude_desktop_config.json`
   **Windows**: `%APPDATA%\Claude\claude_desktop_config.json`
   **Linux**: `~/.config/Claude/claude_desktop_config.json`

   ```json
   {
     "mcpServers": {
       "jgrants": {
         "command": "uvx",
         "args": [
           "fastmcp",
           "run",
           "http://localhost:8000/mcp"
         ]
       }
     }
   }
   ```

   **備考**:
   - localhostでうまくいかない場合は 127.0.0.1 でお試しください
   - `uvx`は`uv`のコマンドラインツール実行機能です（`pip install uv`でインストール）

3. **Claude Desktop を再起動**

## Roo-Code との連携

[Roo-Code](https://roocode.com/) は VS Code 拡張機能で、Streamable-HTTP 経由での MCP サーバー接続をサポートしています。

1. **MCP Server を起動**:
   ```bash
   npm start
   ```

2. **Roo-Code の MCP 設定ファイルを編集**:

   ```json
   {
     "mcpServers": {
       "jgrants": {
         "type": "streamable-http",
         "url": "http://127.0.0.1:8000/mcp",
         "alwaysAllow": [
           "search_subsidies",
           "get_subsidy_detail",
           "get_subsidy_overview",
           "get_file_content",
           "ping"
         ]
       }
     }
   }
   ```

3. **VS Code を再起動**

## Prompts と Resources

MCPサーバーは、LLMが効果的にツールを使用できるよう、プロンプトとリソースを提供します。

### Prompts（動的ガイド）

- **`subsidy_search_guide`**: 補助金検索のベストプラクティスと推奨検索パターン
- **`api_usage_agreement`**: API利用規約と免責事項の確認

### Resources（静的リファレンス）

- **`jgrants://guidelines`**: MCPサーバー利用ガイドライン、API制限、トラブルシューティング

## 利用可能なツール

### 1. `search_subsidies`
補助金を検索します。キーワード、業種、地域、従業員数などで絞り込み可能。

**パラメータ:**
- `keyword` (string): 検索キーワード（2文字以上必須）
- `industry` (string, optional): 業種
- `target_area_search` (string, optional): 対象地域
- `target_number_of_employees` (string, optional): 従業員数制約
- `sort` (string): ソート順（`acceptance_end_datetime` / `acceptance_start_datetime` / `created_date`）
- `order` (string): 昇順/降順（`ASC` / `DESC`）
- `acceptance` (number): 受付状態（`0`: 全て / `1`: 受付中のみ）

### 2. `get_subsidy_detail`
補助金の詳細情報を取得し、添付ファイルをローカルに保存します。

**パラメータ:**
- `subsidy_id` (string): 補助金ID

**返却情報:**
- 補助金の詳細情報（タイトル、補助上限額、受付期間など）
- 添付ファイル情報（公募要領、概要資料、申請様式など）
- ファイル保存先ディレクトリのパス

### 3. `get_subsidy_overview`
補助金の統計情報を取得します（締切期間別、金額規模別の集計）。

**パラメータ:**
- `output_format` (string): 出力形式（`json` / `csv`）

### 4. `get_file_content`
保存済みの添付ファイルの内容を取得します。

**パラメータ:**
- `subsidy_id` (string): 補助金ID
- `filename` (string): ファイル名
- `return_format` (string): 返却形式（`markdown` / `base64`）

**機能:**
- PDF、Word、Excel をMarkdownに自動変換
- PowerPoint、ZIP は Python（`markitdown`）経由で変換（オプション）
- 変換失敗時はBASE64形式で返却

### 5. `ping`
サーバーの疎通確認を行います。

## 開発とテスト

### ユニットテスト

```bash
npm test
```

### 統合テスト（サーバー起動が必要）

```bash
# サーバーを起動
npm start &

# 統合テストを実行
npx tsx tests/test_server.ts
```

### PPTX / ZIP 変換について（オプション）

PPTX/ZIP ファイルを Markdown に変換するには Python 環境と `markitdown` が必要です：

```bash
pip install markitdown
```

Python 環境がない場合は自動的に BASE64 形式にフォールバックします。
詳細は [docs/move/README.md](docs/move/README.md) を参照してください。

## ライセンス

MIT License - 詳細は[LICENSE](LICENSE)ファイルを参照してください。

## 免責事項
本実装は、技術検証を目的としたサンプルコードです。以下の点にご留意ください：
- 本コードは現状のまま提供され、動作の安定性や継続的な保守を保証するものではありません
- Jグランツサービスの検索性や動作の安定性を保証するものではありません
- 実際の利用にあたっては、JグランツAPIの利用規約 (https://www.jgrants-portal.go.jp/open-api) に準じてご利用ください

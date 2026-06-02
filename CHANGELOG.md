# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/ja/1.0.0/).

---

## [2.0.1] - 2026-06-03

### Fixed
- `dist/index.js` に shebang (`#!/usr/bin/env node`) を追加し、npx 経由での実行時にシェルスクリプトとして誤解釈されるバグを修正

---

## [2.0.0] - 2025-06-02

元リポジトリ [jgrants-mcp-server](https://github.com/digital-go-jp/jgrants-mcp-server)
（Digital Agency, Government of Japan）を元に TypeScript 化・改変した非公式実装の初版。

### Added
- TypeScript による全面再実装（元実装は Python）
- FastMCP フレームワーク（TypeScript 版）を採用
- PDF・DOCX・XLSX のネイティブ変換機能（pdf-parse / mammoth / xlsx）
- PPTX・ZIP 変換用 Python フォールバックスクリプト（`scripts/convert.py`）
- Prompts 機能: `subsidy_search_guide`, `api_usage_agreement`
- Resources 機能: `jgrants://guidelines`
- パストラバーサル対策（`safePath()` 関数）
- npm パッケージ化（`npx` による実行対応）
- MCP transport: stdio（`npx -y @ishidad2/jgrants-mcp-server` で直接起動）

### Changed
- MCP transport を HTTP (httpStream) から stdio へ変更
- Claude Desktop 接続方法を `uvx fastmcp run` プロキシ経由から `npx` 直接実行へ変更

---

## [1.0.0] - 元リポジトリ（Digital Agency, Government of Japan）

元実装: https://github.com/digital-go-jp/jgrants-mcp-server

Copyright (c) 2025 Digital Agency, Government of Japan
Licensed under the MIT License

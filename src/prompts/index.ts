import { FastMCP } from "fastmcp";

export function registerPrompts(server: FastMCP): void {
  server.addPrompt({
    name: "subsidy_search_guide",
    description: "補助金検索のガイドとベストプラクティス",
    load: async () => `# jGrants補助金検索ガイド

## 検索時の注意事項
1. **キーワード選択**: 「補助金」「助成金」「事業」など複数のキーワードを試してください
2. **絞り込み条件**: 業種、従業員数、地域などで絞り込むと精度が向上します
3. **締切確認**: 募集終了日時を必ず確認してください

## データ利用時の重要事項
- 出典表示: 「Jグランツ（jGrants）からの出典」である旨を明記してください
- 最新情報: 詳細は公式サイト https://www.jgrants-portal.go.jp/ で確認してください
- API制限: 過度な連続アクセスは避けてください

## 推奨される使い方
1. まず広いキーワード（例: "事業"）で検索
2. 結果を確認して、必要に応じて絞り込み条件を追加
3. 気になる補助金の詳細をget_subsidy_detailで取得
4. PDFファイルがある場合はget_file_contentで内容確認
`,
  });

  server.addPrompt({
    name: "api_usage_agreement",
    description: "jGrants API利用に関する同意事項",
    load: async () => `# jGrants API 利用同意事項

## 以下の点にご同意いただけますか？

1. **出典表示義務**
   - 取得した情報を公開する際は「Jグランツ（jGrants）」からの出典である旨を明記します

2. **情報の確認**
   - 取得した情報は参考情報として扱い、正式な申請前に公式サイトで最新情報を確認します

3. **適切な利用**
   - APIへの過度な連続アクセスを避け、サーバーに負荷をかけないよう配慮します

4. **個人情報の取り扱い**
   - 補助金申請に関する個人情報や企業情報を適切に管理します

これらの条件に同意の上、補助金検索を開始してください。
`,
  });
}

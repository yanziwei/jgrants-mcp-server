import { FastMCP } from "fastmcp";

export function registerResources(server: FastMCP): void {
  server.addResource({
    uri: "jgrants://guidelines",
    name: "jGrants MCP サーバー利用ガイドライン",
    description: "jGrants MCP サーバーの利用ガイドライン（API制限・推奨パターン・注意事項）",
    mimeType: "text/plain",
    load: async () => ({
      text: `jGrants MCP サーバー利用ガイドライン

【重要な注意事項】
- 本サーバーはjGrants公開APIを使用しています
- 取得した情報の出典表示は必須です
- 正式な申請前に必ず公式サイトで最新情報を確認してください

【推奨される検索パターン】
1. 広いキーワードから始める: search_subsidies(keyword="事業")
2. 条件を追加して絞り込む: industry, target_area_search等を指定
3. 統計情報を確認: get_subsidy_overview()
4. 詳細情報を取得: get_subsidy_detail(subsidy_id)

【API制限について】
- 連続的な大量アクセスは避けてください
- エラーが発生した場合は時間を置いて再試行してください
`,
    }),
  });
}

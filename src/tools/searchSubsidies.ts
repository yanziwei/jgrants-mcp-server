import { FastMCP } from "fastmcp";
import { z } from "zod";
import { getJson, API_BASE_URL } from "../lib/httpClient.js";

const ALLOWED_SORTS = new Set(["created_date", "acceptance_start_datetime", "acceptance_end_datetime"]);

export async function searchSubsidiesInternal(params: {
  keyword?: string;
  use_purpose?: string;
  industry?: string;
  target_number_of_employees?: string;
  target_area_search?: string;
  sort?: string;
  order?: string;
  acceptance?: number;
}): Promise<Record<string, unknown>> {
  const keyword = params.keyword ?? "事業";
  const sort = params.sort ?? "acceptance_end_datetime";
  const order = params.order ?? "ASC";
  const acceptance = params.acceptance ?? 1;

  const query: Record<string, string> = {
    keyword,
    sort,
    order,
    acceptance: String(acceptance),
  };
  if (params.use_purpose) query["use_purpose"] = params.use_purpose;
  if (params.industry) query["industry"] = params.industry;
  if (params.target_number_of_employees)
    query["target_number_of_employees"] = params.target_number_of_employees;
  if (params.target_area_search) query["target_area_search"] = params.target_area_search;

  const url = `${API_BASE_URL}/subsidies`;
  const data = await getJson(url, query);

  if ("error" in data) return data;

  if ("result" in data && Array.isArray(data["result"])) {
    return {
      total_count: (data["result"] as unknown[]).length,
      subsidies: data["result"],
      search_conditions: Object.fromEntries(
        Object.entries(query).filter(([k]) => k !== "limit")
      ),
    };
  }
  return { subsidies: [], total_count: 0 };
}

export function registerSearchSubsidies(server: FastMCP): void {
  server.addTool({
    name: "search_subsidies",
    description: `高度な検索条件で補助金を検索します。

このツールは jGrants 公開APIの "補助金検索" をラップしています。
- jGrants ポータル: https://www.jgrants-portal.go.jp/
- ベースURL: https://api.jgrants-portal.go.jp/exp/v1/public
- エンドポイント: GET /subsidies

クエリパラメータ（主なもの）
- keyword: 検索キーワード（2-255文字程度を想定、必須）
- sort: 並び順フィールド（created_date / acceptance_start_datetime / acceptance_end_datetime）
- order: ソート順（ASC / DESC）
- acceptance: 受付期間フィルタ（0=しない, 1=する）
- use_purpose: 利用目的
- industry: 業種
- target_number_of_employees: 従業員数の上限
- target_area_search: 補助対象地域

必須パラメータ
- keyword: 検索キーワード（2〜255文字）`,
    parameters: z.object({
      keyword: z.string().describe("検索キーワード（2〜255文字）"),
      use_purpose: z.string().optional().describe("利用目的"),
      industry: z.string().optional().describe("業種"),
      target_number_of_employees: z.string().optional().describe("従業員数の上限"),
      target_area_search: z.string().optional().describe("補助対象地域"),
      sort: z
        .enum(["created_date", "acceptance_start_datetime", "acceptance_end_datetime"])
        .default("acceptance_end_datetime")
        .describe("ソートフィールド"),
      order: z.enum(["ASC", "DESC"]).default("ASC").describe("ソート順"),
      acceptance: z.number().int().min(0).max(1).default(1).describe("受付期間フィルタ（0=全て / 1=受付中のみ）"),
    }),
    execute: async (args) => {
      const keyword = args.keyword.trim();
      if (keyword.length < 2 || keyword.length > 255) {
        return JSON.stringify({ error: "keyword は2〜255文字の非空文字列で指定してください" });
      }
      if (!ALLOWED_SORTS.has(args.sort)) {
        return JSON.stringify({
          error: "sort は created_date / acceptance_start_datetime / acceptance_end_datetime から選択してください",
        });
      }

      const result = await searchSubsidiesInternal({
        keyword,
        use_purpose: args.use_purpose,
        industry: args.industry,
        target_number_of_employees: args.target_number_of_employees,
        target_area_search: args.target_area_search,
        sort: args.sort,
        order: args.order,
        acceptance: args.acceptance,
      });
      return JSON.stringify(result);
    },
  });
}

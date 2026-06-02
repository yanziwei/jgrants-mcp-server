import { FastMCP } from "fastmcp";
import { z } from "zod";
import { searchSubsidiesInternal } from "./searchSubsidies.js";

interface SubsidyItem {
  acceptance_end_datetime?: string;
  subsidy_max_limit?: string | number;
  id?: string;
  title?: string;
}

function toCsv(rows: string[][]): string {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const s = String(cell);
          return s.includes(",") || s.includes('"') || s.includes("\n")
            ? `"${s.replace(/"/g, '""')}"`
            : s;
        })
        .join(",")
    )
    .join("\n");
}

function convertStatisticsToCsv(stats: Record<string, unknown>): Record<string, unknown> {
  const csv: Record<string, unknown> = {};

  // 締切期間別
  const deadlinePeriod = stats["by_deadline_period"] as Record<string, number>;
  const deadlineLabels: Record<string, string> = {
    accepting: "受付中",
    this_month: "今月締切",
    next_month: "来月締切",
    after_next_month: "再来月以降",
  };
  csv["deadline_statistics"] = toCsv([
    ["期間", "件数"],
    ...Object.entries(deadlinePeriod).map(([k, v]) => [deadlineLabels[k] ?? k, String(v)]),
  ]);

  // 金額規模別
  const amountRange = stats["by_amount_range"] as Record<string, number>;
  const amountLabels: Record<string, string> = {
    under_1m: "100万円以下",
    under_10m: "1000万円以下",
    under_100m: "1億円以下",
    over_100m: "1億円超",
    unspecified: "金額未設定",
  };
  csv["amount_statistics"] = toCsv([
    ["金額規模", "件数"],
    ...Object.entries(amountRange).map(([k, v]) => [amountLabels[k] ?? k, String(v)]),
  ]);

  // 緊急案件
  const urgent = stats["urgent_deadlines"] as Array<{ id?: string; title?: string; days_left?: number }>;
  if (urgent && urgent.length > 0) {
    csv["urgent_deadlines"] = toCsv([
      ["補助金ID", "補助金名", "残り日数"],
      ...urgent.map((u) => [u.id ?? "", u.title ?? "", String(u.days_left ?? "")]),
    ]);
  }

  // 高額補助金
  const highAmount = stats["high_amount_subsidies"] as Array<{ id?: string; title?: string; max_amount?: number }>;
  if (highAmount && highAmount.length > 0) {
    csv["high_amount_subsidies"] = toCsv([
      ["補助金ID", "補助金名", "最大金額"],
      ...highAmount.map((h) => [
        h.id ?? "",
        h.title ?? "",
        h.max_amount != null ? h.max_amount.toLocaleString() : "",
      ]),
    ]);
  }

  csv["total_count"] = stats["total_count"];
  csv["statistics_generated_at"] = stats["statistics_generated_at"];
  csv["format"] = "csv";
  return csv;
}

export function registerGetSubsidyOverview(server: FastMCP): void {
  server.addTool({
    name: "get_subsidy_overview",
    description: `補助金の最新状況を把握します。締切期間別、金額規模別の集計を提供。

- まず search_subsidies（GET /subsidies）を呼び、取得結果に対して集計します
- 受付中や締切までの日数は acceptance_end_datetime を現在時刻と比較して算出します
- 金額は subsidy_max_limit を数値化して分類します（未設定は "unspecified"）

出典表示: 本ツールで取得した情報を利用・公開する際は「Jグランツ（jGrants）からの出典」である旨を明記してください`,
    parameters: z.object({
      output_format: z
        .enum(["json", "csv"])
        .default("json")
        .describe("出力形式（json または csv）"),
    }),
    execute: async (args) => {
      const subsidiesResult = await searchSubsidiesInternal({});
      if ("error" in subsidiesResult) return JSON.stringify(subsidiesResult);

      const subsidies = (subsidiesResult["subsidies"] as SubsidyItem[]) ?? [];
      const now = new Date();

      const stats: Record<string, unknown> = {
        total_count: subsidiesResult["total_count"] ?? 0,
        by_deadline_period: {
          accepting: 0,
          this_month: 0,
          next_month: 0,
          after_next_month: 0,
        },
        by_amount_range: {
          under_1m: 0,
          under_10m: 0,
          under_100m: 0,
          over_100m: 0,
          unspecified: 0,
        },
        urgent_deadlines: [] as Array<{ id?: string; title?: string; days_left: number }>,
        high_amount_subsidies: [] as Array<{ id?: string; title?: string; max_amount: number }>,
        statistics_generated_at: now.toISOString(),
      };

      const byDeadline = stats["by_deadline_period"] as Record<string, number>;
      const byAmount = stats["by_amount_range"] as Record<string, number>;
      const urgent = stats["urgent_deadlines"] as Array<{ id?: string; title?: string; days_left: number }>;
      const highAmount = stats["high_amount_subsidies"] as Array<{ id?: string; title?: string; max_amount: number }>;

      for (const subsidy of subsidies) {
        // 締切による分類
        if (subsidy.acceptance_end_datetime) {
          try {
            const endDate = new Date(subsidy.acceptance_end_datetime);
            const daysLeft = Math.floor((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

            if (daysLeft < 0) {
              // 期限切れはスキップ
            } else if (daysLeft <= 30) {
              byDeadline["this_month"]++;
            } else if (daysLeft <= 60) {
              byDeadline["next_month"]++;
            } else {
              byDeadline["after_next_month"]++;
            }

            if (daysLeft >= 0 && daysLeft <= 14) {
              urgent.push({ id: subsidy.id, title: subsidy.title, days_left: daysLeft });
            }
          } catch {
            // skip
          }
        }

        // 金額による分類
        const maxLimit = subsidy.subsidy_max_limit;
        if (maxLimit != null && maxLimit !== "") {
          try {
            const amount = parseFloat(String(maxLimit));
            if (isNaN(amount)) {
              byAmount["unspecified"]++;
            } else if (amount <= 1_000_000) {
              byAmount["under_1m"]++;
            } else if (amount <= 10_000_000) {
              byAmount["under_10m"]++;
            } else if (amount <= 100_000_000) {
              byAmount["under_100m"]++;
            } else {
              byAmount["over_100m"]++;
            }
            if (amount >= 50_000_000) {
              highAmount.push({ id: subsidy.id, title: subsidy.title, max_amount: amount });
            }
          } catch {
            byAmount["unspecified"]++;
          }
        } else {
          byAmount["unspecified"]++;
        }
      }

      if (args.output_format === "csv") {
        return JSON.stringify(convertStatisticsToCsv(stats));
      }
      return JSON.stringify(stats);
    },
  });
}

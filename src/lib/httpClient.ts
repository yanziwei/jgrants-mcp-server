const API_BASE_URL = process.env.API_BASE_URL ?? "https://api.jgrants-portal.go.jp/exp/v1/public";
const USER_AGENT = "jgrants-mcp-server/2.0 (+https://github.com/yourusername/jgrants-mcp-server)";

const CONNECT_TIMEOUT_MS = 10_000;
const READ_TIMEOUT_MS = 30_000;

export { API_BASE_URL };

export async function getJson(
  url: string,
  params?: Record<string, string>
): Promise<Record<string, unknown>> {
  try {
    const urlObj = new URL(url);
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        urlObj.searchParams.set(key, value);
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), READ_TIMEOUT_MS);

    // Connect timeout via a race
    const connectTimeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("connect timeout")), CONNECT_TIMEOUT_MS)
    );

    let resp: Response;
    try {
      resp = await Promise.race([
        fetch(urlObj.toString(), {
          signal: controller.signal,
          headers: { "User-Agent": USER_AGENT },
        }),
        connectTimeout,
      ]);
    } finally {
      clearTimeout(timeoutId);
    }

    if (!resp.ok) {
      return { error: `HTTPエラー: ${resp.status}` };
    }

    return (await resp.json()) as Record<string, unknown>;
  } catch (e) {
    if (e instanceof Error) {
      if (e.name === "AbortError" || e.message === "connect timeout") {
        return { error: `リクエストがタイムアウトしました: ${e.message}` };
      }
      if (e.message.includes("fetch") || e.message.includes("ECONNREFUSED") || e.message.includes("ENOTFOUND")) {
        return { error: `APIサーバーへの接続に失敗しました: ${e.message}` };
      }
    }
    return { error: `エラーが発生しました: ${String(e)}` };
  }
}

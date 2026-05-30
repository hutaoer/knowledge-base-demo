import { config } from "@/lib/config";

export interface RerankResult {
  index: number;
  relevanceScore: number;
}

interface DashScopeRerankResponse {
  output?: {
    results?: Array<{
      index: number;
      relevance_score: number;
    }>;
  };
  code?: string;
  message?: string;
}

export async function rerankDocuments(
  query: string,
  documents: string[],
  topN: number = config.rerankTopN,
): Promise<RerankResult[]> {
  if (documents.length === 0) {
    return [];
  }

  const response = await fetch(
    "https://dashscope.aliyuncs.com/api/v1/services/rerank/text-rerank/text-rerank",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.dashscopeApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: config.rerankModel,
        input: {
          query,
          documents,
        },
        parameters: {
          top_n: Math.min(topN, documents.length),
          return_documents: false,
        },
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Rerank API failed: ${response.status} ${errorText}`);
  }

  const data = (await response.json()) as DashScopeRerankResponse;

  if (data.code) {
    throw new Error(data.message ?? "Rerank API returned an error");
  }

  return (data.output?.results ?? []).map((item) => ({
    index: item.index,
    relevanceScore: item.relevance_score,
  }));
}

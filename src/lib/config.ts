function requireEnv(name: string, value: string | undefined): string {
  if (!value?.trim()) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function getDashscopeApiKey(): string {
  return requireEnv("DASHSCOPE_API_KEY", process.env.DASHSCOPE_API_KEY);
}

export const config = {
  get dashscopeApiKey() {
    return getDashscopeApiKey();
  },
  milvusUri: process.env.MILVUS_URI ?? "http://localhost:19530",
  milvusCollection: process.env.MILVUS_COLLECTION ?? "kb_documents",
  embeddingModel: process.env.EMBEDDING_MODEL ?? "text-embedding-v4",
  chatModel: process.env.CHAT_MODEL ?? "qwen-plus",
  rerankModel: process.env.RERANK_MODEL ?? "gte-rerank-v2",
  retrieveTopK: Number(process.env.RETRIEVE_TOP_K ?? "20"),
  rerankTopN: Number(process.env.RERANK_TOP_N ?? "5"),
  vectorDim: 1024,
  maxFileSize: 10 * 1024 * 1024,
  chunkSize: 1000,
  chunkOverlap: 200,
};

export function getMilvusAddress(): string {
  const uri = config.milvusUri.replace(/^https?:\/\//, "");
  return uri.includes(":") ? uri : `${uri}:19530`;
}

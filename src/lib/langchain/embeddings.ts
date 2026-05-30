import { AlibabaTongyiEmbeddings } from "@langchain/community/embeddings/alibaba_tongyi";
import { config } from "@/lib/config";

let embeddings: AlibabaTongyiEmbeddings | null = null;

export function getEmbeddings(): AlibabaTongyiEmbeddings {
  if (!embeddings) {
    embeddings = new AlibabaTongyiEmbeddings({
      apiKey: config.dashscopeApiKey,
      modelName: config.embeddingModel as "text-embedding-v4",
    });
  }
  return embeddings;
}

import {
  HumanMessage,
  SystemMessage,
} from "@langchain/core/messages";
import { getEmbeddings } from "@/lib/langchain/embeddings";
import { getChatModel } from "@/lib/langchain/llm";
import { rerankDocuments } from "@/lib/langchain/rerank";
import { similaritySearch, type SearchResult } from "@/lib/milvus/store";
import { config } from "@/lib/config";

export interface SourceReference {
  docId: string;
  filename: string;
  excerpt: string;
  score: number;
}

const SYSTEM_PROMPT = `你是知识库助手。请仅根据提供的上下文回答用户问题。
如果上下文中没有足够信息，请明确回答「根据现有知识库内容，我无法回答该问题」。
回答应准确、简洁，使用中文。
在回答末尾单独列出「引用来源」，格式为：- 文件名：相关摘要。`;

function buildExcerpt(content: string, maxLength = 160): string {
  const normalized = content.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) {
    return normalized;
  }
  return `${normalized.slice(0, maxLength)}...`;
}

export async function retrieveAndRerank(
  query: string,
): Promise<{ contexts: SearchResult[]; sources: SourceReference[] }> {
  const embeddings = getEmbeddings();
  const queryVector = await embeddings.embedQuery(query);
  const candidates = await similaritySearch(queryVector, config.retrieveTopK);

  if (candidates.length === 0) {
    return { contexts: [], sources: [] };
  }

  const reranked = await rerankDocuments(
    query,
    candidates.map((item) => item.content),
    config.rerankTopN,
  );

  const contexts = reranked.map((item) => candidates[item.index]);
  const sources = contexts.map((item, index) => ({
    docId: item.docId,
    filename: item.filename,
    excerpt: buildExcerpt(item.content),
    score: reranked[index]?.relevanceScore ?? item.score,
  }));

  return { contexts, sources };
}

export function buildContextBlock(contexts: SearchResult[]): string {
  if (contexts.length === 0) {
    return "（无相关上下文）";
  }

  return contexts
    .map(
      (item, index) =>
        `[${index + 1}] 文件: ${item.filename}\n内容: ${item.content}`,
    )
    .join("\n\n");
}

export async function* streamAnswer(
  query: string,
): AsyncGenerator<
  | { type: "sources"; sources: SourceReference[] }
  | { type: "token"; content: string }
> {
  const { contexts, sources } = await retrieveAndRerank(query);
  yield { type: "sources", sources };

  const llm = getChatModel();
  const contextBlock = buildContextBlock(contexts);

  const stream = await llm.stream([
    new SystemMessage(SYSTEM_PROMPT),
    new HumanMessage(`上下文：\n${contextBlock}\n\n用户问题：${query}`),
  ]);

  for await (const chunk of stream) {
    const content =
      typeof chunk.content === "string"
        ? chunk.content
        : Array.isArray(chunk.content)
          ? chunk.content
              .map((part) =>
                typeof part === "string" ? part : ("text" in part ? part.text : ""),
              )
              .join("")
          : "";

    if (content) {
      yield { type: "token", content };
    }
  }
}

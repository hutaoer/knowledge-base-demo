import {
  DataType,
  IndexType,
  MetricType,
  MilvusClient,
} from "@zilliz/milvus2-sdk-node";
import { config } from "@/lib/config";
import { getMilvusClient } from "@/lib/milvus/client";

export interface ChunkRecord {
  id: string;
  docId: string;
  filename: string;
  chunkIndex: number;
  content: string;
  vector: number[];
}

export interface SearchResult {
  id: string;
  docId: string;
  filename: string;
  chunkIndex: number;
  content: string;
  score: number;
}

const CONTENT_MAX_LENGTH = 65535;

let collectionReady = false;

async function ensureCollection(client: MilvusClient): Promise<void> {
  if (collectionReady) {
    return;
  }

  const collectionName = config.milvusCollection;
  const hasCollection = await client.hasCollection({ collection_name: collectionName });

  if (!hasCollection.value) {
    await client.createCollection({
      collection_name: collectionName,
      fields: [
        {
          name: "id",
          data_type: DataType.VarChar,
          is_primary_key: true,
          max_length: 64,
        },
        {
          name: "docId",
          data_type: DataType.VarChar,
          max_length: 64,
        },
        {
          name: "filename",
          data_type: DataType.VarChar,
          max_length: 512,
        },
        {
          name: "chunkIndex",
          data_type: DataType.Int64,
        },
        {
          name: "content",
          data_type: DataType.VarChar,
          max_length: CONTENT_MAX_LENGTH,
        },
        {
          name: "vector",
          data_type: DataType.FloatVector,
          dim: config.vectorDim,
        },
      ],
    });

    await client.createIndex({
      collection_name: collectionName,
      field_name: "vector",
      index_type: IndexType.IVF_FLAT,
      metric_type: MetricType.COSINE,
      params: { nlist: 128 },
    });
  }

  await client.loadCollectionSync({ collection_name: collectionName });
  collectionReady = true;
}

export async function addDocuments(chunks: ChunkRecord[]): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  const client = getMilvusClient();
  await ensureCollection(client);

  await client.insert({
    collection_name: config.milvusCollection,
    data: chunks.map((chunk) => ({
      id: chunk.id,
      docId: chunk.docId,
      filename: chunk.filename,
      chunkIndex: chunk.chunkIndex,
      content: chunk.content.slice(0, CONTENT_MAX_LENGTH),
      vector: chunk.vector,
    })),
  });

  await client.flushSync({ collection_names: [config.milvusCollection] });
}

export async function similaritySearch(
  queryVector: number[],
  k: number,
): Promise<SearchResult[]> {
  const client = getMilvusClient();
  await ensureCollection(client);

  const searchResult = await client.search({
    collection_name: config.milvusCollection,
    vector: queryVector,
    limit: k,
    output_fields: ["docId", "filename", "chunkIndex", "content"],
    metric_type: MetricType.COSINE,
    params: { nprobe: 16 },
  });

  const results: SearchResult[] = [];

  for (const hit of searchResult.results) {
    results.push({
      id: String(hit.id),
      docId: String(hit.docId),
      filename: String(hit.filename),
      chunkIndex: Number(hit.chunkIndex),
      content: String(hit.content),
      score: Number(hit.score),
    });
  }

  return results;
}

export async function deleteByDocId(docId: string): Promise<void> {
  const client = getMilvusClient();
  await ensureCollection(client);

  await client.delete({
    collection_name: config.milvusCollection,
    filter: `docId == "${docId}"`,
  });

  await client.flushSync({ collection_names: [config.milvusCollection] });
}

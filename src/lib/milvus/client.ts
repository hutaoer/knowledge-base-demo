import { MilvusClient } from "@zilliz/milvus2-sdk-node";
import { getMilvusAddress } from "@/lib/config";

let client: MilvusClient | null = null;

export function getMilvusClient(): MilvusClient {
  if (!client) {
    client = new MilvusClient({ address: getMilvusAddress() });
  }
  return client;
}

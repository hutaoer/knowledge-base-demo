# 知识库 MVP 使用说明

## 1. 项目简介

本项目是一个面向演示与本地开发的 **RAG（检索增强生成）知识库 MVP**，实现从文档上传到智能问答的完整链路：

1. **文档解析** — 提取 PDF / TXT / MD 文本内容  
2. **分块入库** — 文本切分、向量化、写入 Milvus  
3. **向量检索** — 根据用户问题召回相关片段  
4. **重排序** — 使用 DashScope Rerank 提升相关性  
5. **精准问答** — 通义千问基于上下文流式回答，并展示引用来源  

---

## 2. 系统架构

```mermaid
flowchart TB
    subgraph frontend [前端 Next.js]
        Upload[DocumentUpload 上传]
        DocList[DocumentList 文档列表]
        Chat[ChatPanel 问答]
    end

    subgraph api [API Routes]
        IngestAPI["POST /api/ingest"]
        DocsAPI["GET/DELETE /api/documents"]
        ChatAPI["POST /api/chat"]
    end

    subgraph pipeline [RAG 流水线]
        Parser[文档解析]
        Splitter[文本分块]
        Embed[通义 Embedding]
        Milvus[(Milvus)]
        Rerank[DashScope Rerank]
        LLM[通义 qwen-plus]
    end

    Upload --> IngestAPI
    DocList --> DocsAPI
    Chat --> ChatAPI

    IngestAPI --> Parser --> Splitter --> Embed --> Milvus
    ChatAPI --> Embed --> Milvus --> Rerank --> LLM
    LLM --> Chat
```

---

## 3. 环境要求

| 依赖 | 版本要求 |
|------|----------|
| Node.js | 20.x 及以上 |
| Docker | 用于运行 Milvus |
| 百炼 API Key | 需开通 DashScope 服务 |

---

## 4. 安装与启动

### 4.1 克隆并安装

```bash
git clone <repo-url>
cd knowledge-base-demo
npm install
```

### 4.2 环境变量

复制模板并填写 API Key：

```bash
cp .env.example .env.local
```

| 变量 | 说明 | 默认值 |
|------|------|--------|
| `DASHSCOPE_API_KEY` | 百炼 API Key（**必填**） | — |
| `MILVUS_URI` | Milvus 连接地址 | `http://localhost:19530` |
| `MILVUS_COLLECTION` | Collection 名称 | `kb_documents` |
| `EMBEDDING_MODEL` | 向量模型 | `text-embedding-v4` |
| `CHAT_MODEL` | 对话模型 | `qwen-plus` |
| `RERANK_MODEL` | 重排序模型 | `gte-rerank-v2` |
| `RETRIEVE_TOP_K` | 初检索条数 | `20` |
| `RERANK_TOP_N` | 重排后保留条数 | `5` |

> **安全提示**：`.env.local` 已被 git 忽略，请勿将 API Key 提交到仓库。

### 4.3 启动 Milvus

```bash
docker compose up -d
```

容器说明：

| 容器名 | 用途 |
|--------|------|
| `kb-demo-milvus-etcd` | 元数据存储 |
| `kb-demo-milvus-minio` | 对象存储 |
| `kb-demo-milvus-standalone` | Milvus 主服务（端口 `19530`） |

健康检查：

```bash
curl http://localhost:9091/healthz
```

### 4.4 启动 Web 应用

```bash
npm run dev
```

访问 http://localhost:3000

---

## 5. 使用指南

### 5.1 上传文档

1. 在左侧「上传知识库文档」区域点击选择文件，或拖拽文件到虚线框  
2. 支持格式：`.pdf`、`.txt`、`.md`  
3. 单文件上限：**10MB**  
4. 上传成功后，文档会出现在下方列表，并显示分块数量  

### 5.2 知识库问答

1. 在右侧聊天框输入问题  
2. 系统会先检索相关文档片段，经重排序后交给大模型回答  
3. 回答以**流式**方式输出  
4. 每条回答下方展示**引用来源**（文件名 + 内容摘要）  

### 5.3 删除文档

在文档列表中点击「删除」，会同时删除：

- 本地元数据记录（`data/documents.json`）
- Milvus 中该文档的全部向量分块

---

## 6. RAG 流程详解

### 6.1 入库流程

```
上传文件 → 解析文本 → RecursiveCharacterTextSplitter 分块
         → text-embedding-v4 向量化 → 写入 Milvus
         → 元数据写入 data/documents.json
```

分块参数（可在 `src/lib/config.ts` 调整）：

- `chunkSize`: 1000 字符  
- `chunkOverlap`: 200 字符  

Milvus 存储字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | VarChar | 分块唯一 ID |
| `docId` | VarChar | 文档 ID |
| `filename` | VarChar | 原始文件名 |
| `chunkIndex` | Int64 | 分块序号 |
| `content` | VarChar | 分块文本 |
| `vector` | FloatVector(1024) | 向量 |

### 6.2 问答流程

```
用户问题 → 问题向量化 → Milvus 相似度检索 (topK=20)
        → DashScope Rerank (topN=5)
        → 组装 Prompt → qwen-plus 流式生成
        → 返回回答 + 引用来源
```

System Prompt 要求模型仅基于上下文回答，并在末尾列出引用来源。

---

## 7. API 接口

所有 API 运行在 **Node.js Runtime**（非 Edge）。

### POST `/api/ingest`

上传并入库文档。

- **Content-Type**: `multipart/form-data`
- **Body**: `file` — 文件字段

**成功响应**：

```json
{
  "docId": "uuid",
  "filename": "example.md",
  "chunkCount": 3
}
```

**错误响应**：

```json
{ "error": "错误描述" }
```

### GET `/api/documents`

获取文档列表。

**响应**：

```json
{
  "documents": [
    {
      "id": "uuid",
      "filename": "example.md",
      "size": 1024,
      "chunkCount": 3,
      "createdAt": "2026-05-30T07:44:46.173Z"
    }
  ]
}
```

### DELETE `/api/documents/[id]`

删除指定文档及其向量数据。

**响应**：

```json
{ "success": true }
```

### POST `/api/chat`

流式问答（SSE）。

- **Content-Type**: `application/json`
- **Body**: `{ "message": "你的问题" }`

**响应格式**（`text/event-stream`）：

```
data: {"type":"sources","sources":[{"docId":"...","filename":"...","excerpt":"...","score":0.85}]}

data: {"type":"token","content":"回答片段"}

data: [DONE]
```

---

## 8. 目录结构

```
knowledge-base-demo/
├── docker-compose.yml          # Milvus 本地部署
├── .env.example                # 环境变量模板
├── data/
│   └── documents.json          # 文档元数据（运行时生成）
├── docs/
│   ├── prd.md                  # 产品需求
│   └── guide.md                # 本文档
├── test-fixtures/
│   └── sample.md               # 测试用样例文档
└── src/
    ├── app/
    │   ├── page.tsx            # 主页面
    │   └── api/
    │       ├── ingest/route.ts
    │       ├── documents/route.ts
    │       ├── documents/[id]/route.ts
    │       └── chat/route.ts
    ├── components/
    │   ├── DocumentUpload.tsx
    │   ├── DocumentList.tsx
    │   └── ChatPanel.tsx
    └── lib/
        ├── config.ts           # 环境变量与常量
        ├── metadata-store.ts   # JSON 元数据读写
        ├── milvus/
        │   ├── client.ts       # Milvus 连接
        │   └── store.ts        # 向量增删查
        ├── langchain/
        │   ├── embeddings.ts   # 通义 Embedding
        │   ├── llm.ts          # 通义 Chat
        │   ├── ingest.ts       # 入库流水线
        │   ├── rerank.ts       # DashScope Rerank
        │   └── rag.ts          # 检索 + 问答
        └── parsers/
            └── index.ts        # PDF/TXT/MD 解析
```

---

## 9. 常见问题

### Q: 上传时报 `Unexpected token '<'` 或 500 错误？

**原因**：`DASHSCOPE_API_KEY` 未配置或为空，服务端返回 HTML 错误页。

**解决**：

1. 检查 `.env.local` 中 `DASHSCOPE_API_KEY` 是否已填写  
2. 修改后重启开发服务器：`npm run dev`  

### Q: 上传成功但问答无结果？

**排查**：

1. 确认 Milvus 已启动：`docker compose ps`  
2. 确认健康检查通过：`curl http://localhost:9091/healthz`  
3. 确认文档列表中有已上传文件  

### Q: 端口 3000 冲突？

本机若已有其他服务占用 3000，可使用：

```bash
PORT=3001 npm run dev
```

### Q: Docker 容器名冲突？

本项目 Milvus 容器使用 `kb-demo-*` 前缀。若仍冲突，可修改 `docker-compose.yml` 中的 `container_name`。

### Q: Milvus 连接失败？

确认 `MILVUS_URI` 与 Docker 映射端口一致（默认 `http://localhost:19530`），且 standalone 容器已 healthy。

---

## 10. 生产部署建议

当前为 MVP 版本，生产环境可考虑：

- 将 Milvus 部署为独立集群或使用 Zilliz Cloud  
- 元数据从 JSON 文件迁移至数据库（PostgreSQL 等）  
- 增加用户认证与多知识库隔离  
- 使用对象存储保存原始文件  
- 配置 HTTPS 与 API 限流  

---

## 11. 后续规划

- [ ] 支持 DOCX / 网页抓取  
- [ ] 对话历史持久化  
- [ ] 多知识库切换  
- [ ] Milvus Hybrid Search（BM25 + 向量）  
- [ ] 用户认证 / 多租户  

---

## 12. 参考链接

- [百炼模型服务](https://help.aliyun.com/zh/model-studio/)
- [LangChain.js 集成百炼](https://help.aliyun.com/zh/model-studio/use-bailian-in-langchain)
- [Milvus 文档](https://milvus.io/docs)
- [Next.js 文档](https://nextjs.org/docs)

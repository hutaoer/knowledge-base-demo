# 知识库 MVP

基于 **Next.js + LangChain.js + Milvus + 通义千问（百炼）** 的 RAG 知识库演示项目，支持文档上传、向量检索、重排序与流式问答。

详细说明见 [docs/guide.md](./docs/guide.md)。

## 功能

- 文档解析：PDF / TXT / Markdown
- 向量检索：通义 `text-embedding-v4` + Milvus
- 重排序：DashScope `gte-rerank-v2`
- 精准问答：通义 `qwen-plus` 流式输出 + 引用来源
- 文档管理：列表展示、删除

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

```bash
cp .env.example .env.local
```

在 `.env.local` 中填入 `DASHSCOPE_API_KEY`（[百炼控制台](https://bailian.console.aliyun.com/) 获取）。

### 3. 启动 Milvus

```bash
docker compose up -d
```

### 4. 启动应用

```bash
npm run dev
```

浏览器访问 http://localhost:3000

> 若 3000 端口被占用，可使用 `PORT=3001 npm run dev`。

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | Next.js 16、React 19、Tailwind CSS |
| RAG | LangChain.js |
| 向量库 | Milvus 2.4（Docker Compose） |
| 模型 | 通义 Embedding / Chat / Rerank（DashScope API） |

## 项目结构

```
src/
├── app/                 # 页面与 API 路由
├── components/          # 上传、文档列表、聊天 UI
└── lib/
    ├── langchain/       # 入库、检索、重排、问答
    ├── milvus/          # 向量库操作
    └── parsers/         # 文档解析
```

## 常用命令

```bash
npm run dev      # 开发模式
npm run build    # 生产构建
npm run start    # 生产启动
npm run lint     # 代码检查
docker compose up -d    # 启动 Milvus
docker compose down       # 停止 Milvus
```

## 文档

- [使用说明与架构文档](./docs/guide.md)
- [产品需求（PRD）](./docs/prd.md)

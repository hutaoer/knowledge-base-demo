# 知识库测试文档

本项目是一个基于 Next.js 和 LangChain.js 的知识库 MVP。

## 核心能力

- 文档解析：支持 PDF、TXT、Markdown
- 向量检索：使用通义 text-embedding-v4 模型
- 重排序：使用 DashScope gte-rerank-v2
- 精准问答：基于 qwen-plus 模型

## 测试问题

如果用户问「这个项目支持哪些文档格式？」，应回答 PDF、TXT、MD。

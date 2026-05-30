import { NextResponse } from "next/server";
import { getDocument, removeDocument } from "@/lib/metadata-store";
import { deleteByDocId } from "@/lib/milvus/store";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const document = await getDocument(id);

    if (!document) {
      return NextResponse.json({ error: "文档不存在" }, { status: 404 });
    }

    await deleteByDocId(id);
    await removeDocument(id);

    return NextResponse.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "删除文档失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

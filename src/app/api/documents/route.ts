import { NextResponse } from "next/server";
import { listDocuments } from "@/lib/metadata-store";

export const runtime = "nodejs";

export async function GET() {
  try {
    const documents = await listDocuments();
    return NextResponse.json({ documents });
  } catch (error) {
    const message = error instanceof Error ? error.message : "获取文档列表失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

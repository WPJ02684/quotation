import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { renderQuotationDocx } from "@/lib/quotation-docx";
import { getQuotation } from "@/lib/quotations";
import { downloadBasename } from "@/lib/template";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function attachment(filename: string, contentType: string) {
  const fallback = filename.replace(/[^\x20-\x7E]/g, "_");
  return {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
    "Cache-Control": "no-store",
  };
}

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "請先登入" }, { status: 401 });
  const { id } = await context.params;
  const quotation = getQuotation(Number(id));
  if (!quotation) return NextResponse.json({ error: "找不到這張報價" }, { status: 404 });
  const buffer = await renderQuotationDocx(quotation);
  const filename = `${downloadBasename(quotation)}.docx`;
  return new NextResponse(new Uint8Array(buffer), {
    headers: attachment(filename, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
  });
}

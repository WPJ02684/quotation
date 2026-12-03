import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { renderQuotationPdf } from "@/lib/quotation-pdf";
import { getQuotation } from "@/lib/quotations";
import { downloadBasename } from "@/lib/template";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "請先登入" }, { status: 401 });
  const { id } = await context.params;
  const quotation = getQuotation(Number(id));
  if (!quotation) return NextResponse.json({ error: "找不到這張報價" }, { status: 404 });
  try {
    const buffer = await renderQuotationPdf(quotation);
    const filename = `${downloadBasename(quotation)}.pdf`;
    const fallback = filename.replace(/[^\x20-\x7E]/g, "_");
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "PDF 產生失敗";
    return NextResponse.json(
      { error: message.includes("Executable") ? "尚未安裝 PDF 元件，請先執行 npx playwright install chromium" : "PDF 產生失敗" },
      { status: 500 },
    );
  }
}

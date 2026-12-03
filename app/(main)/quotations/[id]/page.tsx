import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QuotationForm from "@/components/QuotationForm";
import QuotationSheet from "@/components/QuotationSheet";
import { getSession } from "@/lib/auth";
import { formatTaipei, todayIso } from "@/lib/dates";
import { getQuotation } from "@/lib/quotations";

export const dynamic = "force-dynamic";

export default async function QuotationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const { id } = await params;
  const query = await searchParams;
  const quotation = getQuotation(Number(id));
  if (!quotation) notFound();
  const saved = query.saved === "1";

  if (session.role === "admin") {
    return <QuotationForm mode="edit" initial={quotation} quotationId={quotation.id} today={todayIso()} saved={saved} />;
  }

  return (
    <div className="editor">
      <section className="panel">
        <h1>{quotation.clientName}</h1>
        <p className="meta">
          {quotation.creatorName} 建立於 {formatTaipei(quotation.createdAt)}
          {quotation.updatedAt !== quotation.createdAt ? ` · 更新 ${formatTaipei(quotation.updatedAt)}` : ""}
        </p>
        <div className="downloads">
          <a href={`/api/quotations/${quotation.id}/docx`}>下載 Word</a>
          <a href={`/api/quotations/${quotation.id}/pdf`}>下載 PDF</a>
        </div>
        <p className="lock">這張報價已存檔，只有管理員能修改。</p>
        <p>
          <Link href="/quotations">回列表</Link>
        </p>
      </section>
      <div className="preview">
        <QuotationSheet quotation={quotation} logoSrc="/logo.png" />
      </div>
    </div>
  );
}

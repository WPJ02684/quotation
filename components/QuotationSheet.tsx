import { quotationMarkup } from "@/lib/quotation-markup";
import type { QuotationInput } from "@/lib/template";

export default function QuotationSheet({
  quotation,
  logoSrc,
}: {
  quotation: QuotationInput;
  logoSrc: string;
}) {
  return <div dangerouslySetInnerHTML={{ __html: quotationMarkup(quotation, logoSrc) }} />;
}

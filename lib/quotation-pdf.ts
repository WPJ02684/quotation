import fs from "fs";
import path from "path";
import { quotationDocumentHtml } from "@/lib/quotation-markup";
import type { QuotationInput } from "@/lib/template";

export function logoDataUri() {
  const file = fs.readFileSync(path.join(process.cwd(), "public", "logo.png"));
  return `data:image/png;base64,${file.toString("base64")}`;
}

export async function renderQuotationPdf(quotation: QuotationInput) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent(quotationDocumentHtml(quotation, logoDataUri()), { waitUntil: "load" });
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({
      format: "A4",
      printBackground: true,
      preferCSSPageSize: true,
      margin: { top: "0", right: "0", bottom: "0", left: "0" },
    });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}

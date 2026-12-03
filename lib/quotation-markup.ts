import {
  DOC_TITLE,
  LEGAL_PARAGRAPHS,
  MULTIPLIER_ITEM,
  NOTE_1,
  NOTE_2,
  NOTE_4,
  NOTE_5,
  OTHER_ITEMS,
  RATE_LINES,
  SERVICE_TYPES,
  SLOGAN,
  STATUTORY_ITEMS,
  note3Parts,
  note6Parts,
  note7Text,
  type QuotationInput,
  type QuoteItem,
} from "@/lib/template";

function styles(coffee: string) {
  return `
@page { size: A4; margin: 0; }
html, body.qs-print { margin: 0; padding: 0; background: #fff; }
.qs-sheet {
  width: 210mm;
  min-height: 297mm;
  box-sizing: border-box;
  padding: 11mm 12mm 10mm;
  background: #fff;
  color: #111;
  font-family: "Microsoft JhengHei", "PingFang TC", "Noto Sans CJK TC", "Noto Sans TC", sans-serif;
  font-size: 10.5pt;
  line-height: 1.45;
}
.qs-print .qs-sheet { min-height: 297mm; height: auto; overflow: visible; }
.qs-head { position: relative; min-height: 22mm; margin-bottom: 3mm; }
.qs-logo { position: absolute; left: 0; top: 0; width: 20mm; height: 20mm; object-fit: contain; }
.qs-head-text { padding-left: 22mm; }
.qs-slogan {
  margin: 1mm 0 1mm;
  text-align: center;
  color: #2f5496;
  font-size: 10.5pt;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.qs-title {
  margin: 0;
  text-align: center;
  font-size: 16pt;
  font-weight: 700;
  line-height: 1.35;
  text-decoration: underline;
  text-decoration-color: #111;
  text-underline-offset: 3px;
}
.qs-coffee { color: ${coffee}; }
.qs-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
.qs-table th, .qs-table td {
  border: 1px solid #222;
  padding: 1.1mm 1.6mm;
  vertical-align: middle;
  font-weight: 400;
}
.qs-table th { text-align: center; font-weight: 700; }
.qs-service { text-align: left; letter-spacing: 0.04em; }
.qs-service span { margin-right: 1.2em; }
.qs-mid { text-align: center; letter-spacing: 0.28em; }
.qs-mid.qs-tight { letter-spacing: 0.08em; }
.qs-legal { text-align: left; letter-spacing: 0; line-height: 1.55; vertical-align: middle; }
.qs-legal p { margin: 0 0 1.5mm; }
.qs-legal p:last-child { margin-bottom: 0; }
.qs-job { text-align: center; font-size: 12pt; letter-spacing: 0.2em; }
.qs-rates { letter-spacing: 0; line-height: 1.45; }
.qs-rates p { margin: 0; }
.qs-notes-head {
  display: flex;
  justify-content: space-between;
  gap: 8mm;
  margin: 3.5mm 0 1.5mm;
  font-weight: 700;
}
.qs-date { font-weight: 700; text-decoration: underline; text-underline-offset: 2px; }
.qs-note { margin: 0; padding-left: 1.35em; text-indent: -1.35em; }
.qs-sales {
  margin: 3mm 0 0;
  color: ${coffee};
  font-size: 14pt;
  font-weight: 700;
  letter-spacing: 0.02em;
}
`;
}

function esc(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function middleClass(label: string) {
  return label.length >= 5 ? "qs-mid qs-tight" : "qs-mid";
}

function rateHtml(item: QuoteItem) {
  return RATE_LINES.map((line) => {
    const amount = item[line.key] ? esc(String(item[line.key])) : "　　";
    return `<p>請款<span class="qs-coffee">${amount}</span>${esc(line.suffix)}</p>`;
  }).join("");
}

function partsHtml(parts: Array<{ text: string; coffee?: boolean }>) {
  return parts.map((part) => (part.coffee ? `<span class="qs-coffee">${esc(part.text)}</span>` : esc(part.text))).join("");
}

export function quotationMarkup(quotation: QuotationInput, logoSrc: string, options?: { ink?: "coffee" | "black" }) {
  const coffee = options?.ink === "black" ? "#111" : "#8b5a5a";
  const client = esc(quotation.clientName || "客戶名稱");
  const chosen = new Set(quotation.serviceTypes ?? []);
  const service = SERVICE_TYPES.map((type) => `<span>${chosen.has(type) ? "■" : "□"} ${esc(type)}</span>`).join("");
  const items = quotation.items?.length ? quotation.items : [{ jobTitle: "", rateRegular: 0, rateOt134: 0, rateOt167: 0, rateOt2: 0, rateOt267: 0 }];
  const statutory = STATUTORY_ITEMS.map((item, index) => {
    const label = index === 0 ? `<th rowspan="${STATUTORY_ITEMS.length}">法定項目</th>` : "";
    const legal =
      index === 0
        ? `<td class="qs-legal" rowspan="${STATUTORY_ITEMS.length + OTHER_ITEMS.length + 1}">${LEGAL_PARAGRAPHS.map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}</td>`
        : "";
    return `<tr>${label}<td class="${middleClass(item)}">${esc(item)}</td>${legal}</tr>`;
  }).join("");
  const other = OTHER_ITEMS.map((item, index) => {
    const label = index === 0 ? `<th rowspan="${OTHER_ITEMS.length}">其它費用</th>` : "";
    return `<tr>${label}<td class="${middleClass(item)}">${esc(item)}</td></tr>`;
  }).join("");
  const amountRows = items
    .map((item, index) => {
      const label = index === 0 ? `<th rowspan="${items.length}">金　額</th>` : "";
      return `<tr>${label}<td class="qs-job qs-coffee">${esc(item.jobTitle || "職稱")}</td><td class="qs-rates">${rateHtml(item)}</td></tr>`;
    })
    .join("");
  const note3Class = quotation.note3Mode === "custom" ? "qs-note qs-coffee" : "qs-note";

  return `<article class="qs-sheet"><style>${styles(coffee)}</style>
    <header class="qs-head">
      <img class="qs-logo" src="${esc(logoSrc)}" alt="建言人力派遣" />
      <div class="qs-head-text">
        <p class="qs-slogan">${esc(SLOGAN)}</p>
        <h1 class="qs-title"><span class="qs-coffee">${client}</span> ${esc(DOC_TITLE)}</h1>
      </div>
    </header>
    <table class="qs-table">
      <colgroup><col style="width:18%" /><col style="width:30%" /><col style="width:52%" /></colgroup>
      <tbody>
        <tr><th>服務類型</th><td class="qs-service" colspan="2">${service}</td></tr>
        ${statutory}
        ${other}
        <tr><th>總倍率</th><td class="${middleClass(MULTIPLIER_ITEM)}">${esc(MULTIPLIER_ITEM)}</td></tr>
        ${amountRows}
      </tbody>
    </table>
    <div class="qs-notes-head">
      <span>內容說明：</span>
      <span>報價時間：<span class="qs-coffee qs-date">${esc(quotation.quoteDate || "　")}</span></span>
    </div>
    <p class="qs-note">1. ${esc(NOTE_1)}</p>
    <p class="qs-note">2. ${esc(NOTE_2)}</p>
    <p class="${note3Class}">3. ${partsHtml(note3Parts(quotation))}</p>
    <p class="qs-note">4. ${esc(NOTE_4)}</p>
    <p class="qs-note">5. ${esc(NOTE_5)}</p>
    <p class="qs-note">6. ${partsHtml(note6Parts(quotation))}</p>
    <p class="qs-note qs-coffee">7. ${esc(note7Text(quotation))}</p>
    <p class="qs-sales">業務${esc(quotation.salesName || "　　")} 公司電話：${esc(quotation.salesPhone)} 手機：${esc(quotation.salesMobile)}</p>
  </article>`;
}

export function quotationDocumentHtml(quotation: QuotationInput, logoSrc: string) {
  return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><title>派遣服務報價單</title></head><body class="qs-print">${quotationMarkup(quotation, logoSrc, { ink: "black" })}</body></html>`;
}

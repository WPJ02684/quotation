export const BLUE = "2F5496";

export const SLOGAN = "合法、專業、誠信的企業好夥伴—建言人力派遣";
export const DOC_TITLE = "派遣服務報價單";

export const SERVICE_TYPES = ["長期人力派遣", "短期人力派遣", "臨時工"] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const STATUTORY_ITEMS = ["勞保", "健保", "職災保險", "工資墊償", "就業保險", "勞工退休準備金"];
export const OTHER_ITEMS = ["三節禮金", "團保", "其他支出補助"];
export const MULTIPLIER_ITEM = "行政管理費";

export const LEGAL_PARAGRAPHS = [
  "左列各項費用依相關法令，由建言人力派遣行負責辦理及支付費用，所發生費用已合併在下述總金額每小時新台幣請款。",
  "不再另行支付建言企業管理顧問股份有限公司。",
];

export const RATE_LINES = [
  { key: "rateRegular", label: "一般工時 1–8H", suffix: " 元/H(一般工時1-8H)", placeholder: "285" },
  { key: "rateOt134", label: "加班 ×1.34", suffix: " 元/H(加班工時*1.34)", placeholder: "296" },
  { key: "rateOt167", label: "加班 ×1.67", suffix: " 元/H(加班工時*1.67)", placeholder: "365" },
  { key: "rateOt2", label: "加班 ×2", suffix: " 元/H(加班工時*2)", placeholder: "435" },
  { key: "rateOt267", label: "加班 ×2.67", suffix: " 元/H(加班工時*2.67)", placeholder: "575" },
] as const;

export type RateKey = (typeof RATE_LINES)[number]["key"];

export const NOTE_1 = "全程派遣費用：表列以上列請款核算薪資。";
export const NOTE_2 = "派遣員工於上班日起算7天內為訓練期，若貴公司認為員工不適任請於訓練期間告知。";
export const NOTE_4 = "如因政府法令修改造成相關成本之變動報價內容得依政府法令修訂之。";
export const NOTE_5 = "以上各項費用不含稅。";

export type NoteMode = "standard" | "custom";

export type QuoteItem = {
  jobTitle: string;
  rateRegular: number;
  rateOt134: number;
  rateOt167: number;
  rateOt2: number;
  rateOt267: number;
};

export type NotePart = { text: string; coffee?: boolean };

export type QuotationInput = {
  clientName: string;
  serviceTypes: ServiceType[];
  items: QuoteItem[];
  quoteDate: string;
  note3Mode: NoteMode;
  conversionFee: number;
  note3Custom: string;
  paymentDay: number;
  note7Mode: NoteMode;
  paidLeaveBearer: string;
  note7Custom: string;
  salesName: string;
  salesPhone: string;
  salesMobile: string;
};

export type Quotation = QuotationInput & {
  id: number;
  createdBy: number;
  creatorName: string;
  createdAt: string;
  updatedAt: string;
};

export function serviceMark(selected: ServiceType[]) {
  const chosen = new Set(selected);
  return SERVICE_TYPES.map((type) => `${chosen.has(type) ? "■" : "□"} ${type}`).join("    ");
}

export function jobSummary(items: QuoteItem[]) {
  return items.map((item) => item.jobTitle).filter(Boolean).join("、");
}

export function note3Parts(quotation: Pick<QuotationInput, "note3Mode" | "conversionFee" | "note3Custom">): NotePart[] {
  if (quotation.note3Mode === "custom") {
    return [{ text: quotation.note3Custom || "　", coffee: true }];
  }
  const fee = quotation.conversionFee ? String(quotation.conversionFee) : "　　";
  return [
    { text: "派遣完成後，乙方派遣之員工如要轉為正職人員需工作滿3個月，滿3個月-6個月轉正職費用收取" },
    { text: fee, coffee: true },
    { text: "元。滿6個月以上轉正職不需費用" },
  ];
}

export function note6Parts(quotation: Pick<QuotationInput, "paymentDay">): NotePart[] {
  return [
    { text: "付款方式:當月考勤薪資請於隔月" },
    { text: quotation.paymentDay ? String(quotation.paymentDay) : "　", coffee: true },
    { text: "號入帳" },
  ];
}

export function note7Text(quotation: Pick<QuotationInput, "note7Mode" | "paidLeaveBearer" | "note7Custom">) {
  if (quotation.note7Mode === "custom") return quotation.note7Custom || "　";
  return `有薪假負擔：${quotation.paidLeaveBearer || "　"}`;
}

export function downloadBasename(quotation: Pick<QuotationInput, "clientName" | "quoteDate">) {
  const client = quotation.clientName.replace(/[\\/:*?"<>|]/g, "").trim() || "報價單";
  return `${client}_派遣服務報價單_${quotation.quoteDate.replace(/\//g, "-")}`;
}

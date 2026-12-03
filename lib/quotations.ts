import { isRealIsoDate, rocToIso } from "@/lib/dates";
import { getDb } from "@/lib/db";
import {
  SERVICE_TYPES,
  jobSummary,
  type NoteMode,
  type Quotation,
  type QuotationInput,
  type QuoteItem,
  type ServiceType,
} from "@/lib/template";

type QuotationRow = {
  id: number;
  created_by: number;
  client_name: string;
  service_type: string;
  service_types: string | null;
  job_title: string;
  items_json: string | null;
  rate_regular: number;
  rate_ot134: number;
  rate_ot167: number;
  rate_ot2: number;
  rate_ot267: number;
  quote_date: string;
  paid_leave_bearer: string;
  note3_mode: string | null;
  conversion_fee: number | null;
  note3_custom: string | null;
  payment_day: number | null;
  note7_mode: string | null;
  note7_custom: string | null;
  sales_name: string;
  sales_phone: string;
  sales_mobile: string;
  created_at: string;
  updated_at: string;
  creator_name: string;
};

const SELECT = `
  SELECT q.*, u.display_name AS creator_name
  FROM quotations q
  JOIN users u ON u.id = q.created_by
`;

function parseServices(row: QuotationRow): ServiceType[] {
  const parsed = parseJson<string[]>(row.service_types);
  const values = (parsed ?? row.service_type.split("、")).filter((value): value is ServiceType =>
    SERVICE_TYPES.includes(value as ServiceType),
  );
  return values.length ? values : ["短期人力派遣"];
}

function parseItems(row: QuotationRow): QuoteItem[] {
  const parsed = parseJson<QuoteItem[]>(row.items_json);
  if (parsed?.length) return parsed;
  return [
    {
      jobTitle: row.job_title,
      rateRegular: row.rate_regular,
      rateOt134: row.rate_ot134,
      rateOt167: row.rate_ot167,
      rateOt2: row.rate_ot2,
      rateOt267: row.rate_ot267,
    },
  ];
}

function parseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function noteMode(value: string | null): NoteMode {
  return value === "custom" ? "custom" : "standard";
}

function mapQuotation(row: QuotationRow): Quotation {
  return {
    id: row.id,
    createdBy: row.created_by,
    creatorName: row.creator_name,
    clientName: row.client_name,
    serviceTypes: parseServices(row),
    items: parseItems(row),
    quoteDate: row.quote_date,
    note3Mode: noteMode(row.note3_mode),
    conversionFee: row.conversion_fee ?? 15000,
    note3Custom: row.note3_custom ?? "",
    paymentDay: row.payment_day ?? 10,
    note7Mode: noteMode(row.note7_mode),
    paidLeaveBearer: row.paid_leave_bearer,
    note7Custom: row.note7_custom ?? "",
    salesName: row.sales_name,
    salesPhone: row.sales_phone,
    salesMobile: row.sales_mobile,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function clean(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function readRate(value: unknown) {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(number) || number <= 0 || number > 100000) return null;
  return number;
}

function readItem(value: Partial<QuoteItem> | undefined): QuoteItem | null {
  if (!value) return null;
  const jobTitle = clean(value.jobTitle, 40);
  if (!jobTitle) return null;
  const rateRegular = readRate(value.rateRegular);
  const rateOt134 = readRate(value.rateOt134);
  const rateOt167 = readRate(value.rateOt167);
  const rateOt2 = readRate(value.rateOt2);
  const rateOt267 = readRate(value.rateOt267);
  if ([rateRegular, rateOt134, rateOt167, rateOt2, rateOt267].some((rate) => rate == null)) return null;
  return { jobTitle, rateRegular: rateRegular as number, rateOt134: rateOt134 as number, rateOt167: rateOt167 as number, rateOt2: rateOt2 as number, rateOt267: rateOt267 as number };
}

export function validateQuotation(input: Partial<QuotationInput>): { ok: true; value: QuotationInput } | { ok: false; error: string } {
  const clientName = clean(input.clientName, 80);
  const paidLeaveBearer = clean(input.paidLeaveBearer, 40);
  const note3Custom = clean(input.note3Custom, 300);
  const note7Custom = clean(input.note7Custom, 200);
  const salesName = clean(input.salesName, 40);
  const salesPhone = clean(input.salesPhone, 40);
  const salesMobile = clean(input.salesMobile, 40);
  const quoteDate = clean(input.quoteDate, 12);
  const serviceTypes = (input.serviceTypes ?? []).filter((type): type is ServiceType => SERVICE_TYPES.includes(type));
  const note3Mode: NoteMode = input.note3Mode === "custom" ? "custom" : "standard";
  const note7Mode: NoteMode = input.note7Mode === "custom" ? "custom" : "standard";
  const items = (input.items ?? []).map((item) => readItem(item)).filter((item): item is QuoteItem => item != null);
  const conversionFee = readRate(input.conversionFee);
  const paymentDay = typeof input.paymentDay === "number" ? input.paymentDay : Number(input.paymentDay);

  if (!clientName) return { ok: false, error: "請填客戶名稱" };
  if (!serviceTypes.length) return { ok: false, error: "請至少勾一種服務類型" };
  if (!items.length || items.length !== (input.items ?? []).length) {
    return { ok: false, error: "每個報價項目都要填職稱，請款金額請填 1 到 100000 的整數" };
  }
  if (items.length > 8) return { ok: false, error: "報價項目最多 8 個" };
  if (!isRealIsoDate(rocToIso(quoteDate))) return { ok: false, error: "報價日期不正確" };
  if (note3Mode === "custom") {
    if (!note3Custom) return { ok: false, error: "請填第 3 項說明" };
  } else if (conversionFee == null) {
    return { ok: false, error: "轉正職費用請填 1 到 100000 的整數" };
  }
  if (!Number.isInteger(paymentDay) || paymentDay < 1 || paymentDay > 31) return { ok: false, error: "入帳日請填 1 到 31" };
  if (note7Mode === "custom") {
    if (!note7Custom) return { ok: false, error: "請填第 7 項說明" };
  } else if (!paidLeaveBearer) {
    return { ok: false, error: "請填有薪假負擔" };
  }
  if (!salesName) return { ok: false, error: "請填業務姓名" };

  return {
    ok: true,
    value: {
      clientName,
      serviceTypes,
      items,
      quoteDate,
      note3Mode,
      conversionFee: conversionFee ?? 0,
      note3Custom,
      paymentDay,
      note7Mode,
      paidLeaveBearer,
      note7Custom,
      salesName,
      salesPhone,
      salesMobile,
    },
  };
}

export type QuotationQuery = {
  client?: string;
  job?: string;
  from?: string;
  to?: string;
  creator?: number;
};

export function listQuotations(query: QuotationQuery) {
  const where: string[] = [];
  const params: Array<string | number> = [];
  if (query.client) {
    where.push("q.client_name LIKE ? ESCAPE '\\'");
    params.push(`%${query.client.replace(/[\\%_]/g, (char) => `\\${char}`)}%`);
  }
  if (query.job) {
    where.push("q.job_title LIKE ? ESCAPE '\\'");
    params.push(`%${query.job.replace(/[\\%_]/g, (char) => `\\${char}`)}%`);
  }
  if (query.from) {
    where.push("q.quote_date >= ?");
    params.push(query.from);
  }
  if (query.to) {
    where.push("q.quote_date <= ?");
    params.push(query.to);
  }
  if (query.creator) {
    where.push("q.created_by = ?");
    params.push(query.creator);
  }
  const sql = `${SELECT} ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY q.quote_date DESC, q.id DESC LIMIT 500`;
  const rows = getDb().prepare(sql).all(...params) as QuotationRow[];
  return rows.map(mapQuotation);
}

export function getQuotation(id: number) {
  if (!Number.isInteger(id) || id <= 0) return null;
  const row = getDb().prepare(`${SELECT} WHERE q.id = ?`).get(id) as QuotationRow | undefined;
  return row ? mapQuotation(row) : null;
}

function legacyFields(input: QuotationInput) {
  const first = input.items[0];
  return {
    serviceType: input.serviceTypes.join("、"),
    jobTitle: jobSummary(input.items),
    rateRegular: first.rateRegular,
    rateOt134: first.rateOt134,
    rateOt167: first.rateOt167,
    rateOt2: first.rateOt2,
    rateOt267: first.rateOt267,
  };
}

export function insertQuotation(createdBy: number, input: QuotationInput) {
  const now = new Date().toISOString();
  const legacy = legacyFields(input);
  const result = getDb()
    .prepare(
      `INSERT INTO quotations (
        created_by, client_name, service_type, service_types, job_title, items_json,
        rate_regular, rate_ot134, rate_ot167, rate_ot2, rate_ot267,
        quote_date, paid_leave_bearer, note3_mode, conversion_fee, note3_custom,
        payment_day, note7_mode, note7_custom, sales_name, sales_phone, sales_mobile,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      createdBy,
      input.clientName,
      legacy.serviceType,
      JSON.stringify(input.serviceTypes),
      legacy.jobTitle,
      JSON.stringify(input.items),
      legacy.rateRegular,
      legacy.rateOt134,
      legacy.rateOt167,
      legacy.rateOt2,
      legacy.rateOt267,
      input.quoteDate,
      input.paidLeaveBearer,
      input.note3Mode,
      input.conversionFee,
      input.note3Custom,
      input.paymentDay,
      input.note7Mode,
      input.note7Custom,
      input.salesName,
      input.salesPhone,
      input.salesMobile,
      now,
      now,
    );
  return Number(result.lastInsertRowid);
}

export function updateQuotation(id: number, input: QuotationInput) {
  const legacy = legacyFields(input);
  const result = getDb()
    .prepare(
      `UPDATE quotations SET
        client_name = ?, service_type = ?, service_types = ?, job_title = ?, items_json = ?,
        rate_regular = ?, rate_ot134 = ?, rate_ot167 = ?, rate_ot2 = ?, rate_ot267 = ?,
        quote_date = ?, paid_leave_bearer = ?, note3_mode = ?, conversion_fee = ?, note3_custom = ?,
        payment_day = ?, note7_mode = ?, note7_custom = ?, sales_name = ?, sales_phone = ?, sales_mobile = ?,
        updated_at = ?
      WHERE id = ?`,
    )
    .run(
      input.clientName,
      legacy.serviceType,
      JSON.stringify(input.serviceTypes),
      legacy.jobTitle,
      JSON.stringify(input.items),
      legacy.rateRegular,
      legacy.rateOt134,
      legacy.rateOt167,
      legacy.rateOt2,
      legacy.rateOt267,
      input.quoteDate,
      input.paidLeaveBearer,
      input.note3Mode,
      input.conversionFee,
      input.note3Custom,
      input.paymentDay,
      input.note7Mode,
      input.note7Custom,
      input.salesName,
      input.salesPhone,
      input.salesMobile,
      new Date().toISOString(),
      id,
    );
  return result.changes > 0;
}

export function deleteQuotation(id: number) {
  const result = getDb().prepare("DELETE FROM quotations WHERE id = ?").run(id);
  return result.changes > 0;
}

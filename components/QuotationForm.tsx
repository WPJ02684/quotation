"use client";

import { useState, useTransition } from "react";
import QuotationSheet from "@/components/QuotationSheet";
import { createQuotation, removeQuotation, saveQuotation } from "@/lib/actions";
import { isoToRoc, rocToIso } from "@/lib/dates";
import { RATE_LINES, SERVICE_TYPES, type NoteMode, type QuotationInput, type RateKey, type ServiceType } from "@/lib/template";

type FormItem = {
  key: string;
  jobTitle: string;
  rateRegular: string;
  rateOt134: string;
  rateOt167: string;
  rateOt2: string;
  rateOt267: string;
};

type FormState = {
  clientName: string;
  serviceTypes: ServiceType[];
  items: FormItem[];
  quoteDate: string;
  note3Mode: NoteMode;
  conversionFee: string;
  note3Custom: string;
  paymentDay: string;
  note7Mode: NoteMode;
  paidLeaveBearer: string;
  note7Custom: string;
  salesName: string;
  salesPhone: string;
  salesMobile: string;
};

let itemKey = 0;

function blankItem(partial?: Partial<FormItem>): FormItem {
  itemKey += 1;
  return {
    key: `item-${itemKey}`,
    jobTitle: partial?.jobTitle ?? "",
    rateRegular: partial?.rateRegular ?? "",
    rateOt134: partial?.rateOt134 ?? "",
    rateOt167: partial?.rateOt167 ?? "",
    rateOt2: partial?.rateOt2 ?? "",
    rateOt267: partial?.rateOt267 ?? "",
  };
}

function rateText(value: number) {
  return value ? String(value) : "";
}

function toForm(initial: QuotationInput, dateIso: string): FormState {
  const items = initial.items.length
    ? initial.items.map((item) =>
        blankItem({
          jobTitle: item.jobTitle,
          rateRegular: rateText(item.rateRegular),
          rateOt134: rateText(item.rateOt134),
          rateOt167: rateText(item.rateOt167),
          rateOt2: rateText(item.rateOt2),
          rateOt267: rateText(item.rateOt267),
        }),
      )
    : [blankItem()];
  return {
    clientName: initial.clientName,
    serviceTypes: initial.serviceTypes,
    items,
    quoteDate: initial.quoteDate ? rocToIso(initial.quoteDate) : dateIso,
    note3Mode: initial.note3Mode,
    conversionFee: initial.conversionFee ? String(initial.conversionFee) : "",
    note3Custom: initial.note3Custom,
    paymentDay: initial.paymentDay ? String(initial.paymentDay) : "",
    note7Mode: initial.note7Mode,
    paidLeaveBearer: initial.paidLeaveBearer,
    note7Custom: initial.note7Custom,
    salesName: initial.salesName,
    salesPhone: initial.salesPhone,
    salesMobile: initial.salesMobile,
  };
}

function toInput(state: FormState): QuotationInput {
  return {
    clientName: state.clientName,
    serviceTypes: state.serviceTypes,
    items: state.items.map((item) => ({
      jobTitle: item.jobTitle,
      rateRegular: Number(item.rateRegular),
      rateOt134: Number(item.rateOt134),
      rateOt167: Number(item.rateOt167),
      rateOt2: Number(item.rateOt2),
      rateOt267: Number(item.rateOt267),
    })),
    quoteDate: isoToRoc(state.quoteDate),
    note3Mode: state.note3Mode,
    conversionFee: Number(state.conversionFee),
    note3Custom: state.note3Custom,
    paymentDay: Number(state.paymentDay),
    note7Mode: state.note7Mode,
    paidLeaveBearer: state.paidLeaveBearer,
    note7Custom: state.note7Custom,
    salesName: state.salesName,
    salesPhone: state.salesPhone,
    salesMobile: state.salesMobile,
  };
}

export default function QuotationForm({
  mode,
  initial,
  quotationId,
  today,
  saved,
}: {
  mode: "create" | "edit";
  initial: QuotationInput;
  quotationId?: number;
  today: string;
  saved?: boolean;
}) {
  const [state, setState] = useState<FormState>(() => toForm(initial, today));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const preview = toInput(state);

  function toggleService(type: ServiceType) {
    setState((current) => ({
      ...current,
      serviceTypes: current.serviceTypes.includes(type)
        ? current.serviceTypes.filter((item) => item !== type)
        : [...current.serviceTypes, type],
    }));
  }

  function updateItem(key: string, field: keyof Omit<FormItem, "key">, value: string) {
    setState((current) => ({
      ...current,
      items: current.items.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    }));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    const column = (key: string) => data.getAll(key).map(String);
    const titles = column("itemJobTitle");
    const input: QuotationInput = {
      clientName: text("clientName"),
      serviceTypes: column("serviceTypes") as QuotationInput["serviceTypes"],
      items: titles.map((jobTitle, index) => ({
        jobTitle,
        rateRegular: Number(column("itemRateRegular")[index]),
        rateOt134: Number(column("itemRateOt134")[index]),
        rateOt167: Number(column("itemRateOt167")[index]),
        rateOt2: Number(column("itemRateOt2")[index]),
        rateOt267: Number(column("itemRateOt267")[index]),
      })),
      quoteDate: isoToRoc(text("quoteDate")),
      note3Mode: text("note3Mode") === "custom" ? "custom" : "standard",
      conversionFee: Number(text("conversionFee")),
      note3Custom: text("note3Custom"),
      paymentDay: Number(text("paymentDay")),
      note7Mode: text("note7Mode") === "custom" ? "custom" : "standard",
      paidLeaveBearer: text("paidLeaveBearer"),
      note7Custom: text("note7Custom"),
      salesName: text("salesName"),
      salesPhone: text("salesPhone"),
      salesMobile: text("salesMobile"),
    };
    setError("");
    startTransition(async () => {
      const result = mode === "create" ? await createQuotation(input) : await saveQuotation(quotationId ?? 0, input);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="editor">
      <form className="panel" onSubmit={onSubmit}>
        <div className="panel-head">
          <h1>{mode === "create" ? "新增報價" : "修改報價"}</h1>
          <p>咖啡字會印在報價單上，其餘版面固定。</p>
        </div>
        {saved ? <p className="banner">已儲存。再下載的 Word 與 PDF 會用這份內容。</p> : null}
        {mode === "edit" && quotationId ? (
          <div className="downloads">
            <a href={`/api/quotations/${quotationId}/docx`}>下載 Word</a>
            <a href={`/api/quotations/${quotationId}/pdf`}>下載 PDF</a>
          </div>
        ) : null}
        {error ? <p className="banner danger">{error}</p> : null}

        <label>
          客戶名稱
          <input name="clientName" value={state.clientName} onChange={(event) => setState({ ...state, clientName: event.target.value })} required maxLength={80} />
        </label>

        <fieldset>
          <legend>服務類型（可複選）</legend>
          {SERVICE_TYPES.map((type) => (
            <label key={type} className="check">
              <input type="checkbox" name="serviceTypes" value={type} checked={state.serviceTypes.includes(type)} onChange={() => toggleService(type)} />
              {type}
            </label>
          ))}
        </fieldset>

        <div className="item-head">
          <h2>報價項目</h2>
          <button
            type="button"
            className="quiet"
            disabled={state.items.length >= 8}
            onClick={() => setState({ ...state, items: [...state.items, blankItem()] })}
          >
            新增項目
          </button>
        </div>
        {state.items.map((item, index) => (
          <fieldset key={item.key} className="item-block">
            <legend>項目 {index + 1}</legend>
            <label>
              職稱
              <input
                name="itemJobTitle"
                value={item.jobTitle}
                placeholder={index === 0 ? "早班作業員" : index === 1 ? "中班作業員" : "夜班作業員"}
                maxLength={40}
                onChange={(event) => updateItem(item.key, "jobTitle", event.target.value)}
                required
              />
            </label>
            <div className="rates">
              {RATE_LINES.map((line) => (
                <label key={line.key}>
                  {line.label}
                  <input
                    name={`item${line.key[0].toUpperCase()}${line.key.slice(1)}`}
                    inputMode="numeric"
                    value={item[line.key as RateKey]}
                    placeholder={line.placeholder}
                    onChange={(event) => updateItem(item.key, line.key, event.target.value.replace(/[^\d]/g, ""))}
                    required
                  />
                </label>
              ))}
            </div>
            {state.items.length > 1 ? (
              <button
                type="button"
                className="quiet"
                onClick={() => setState({ ...state, items: state.items.filter((entry) => entry.key !== item.key) })}
              >
                移除此項
              </button>
            ) : null}
          </fieldset>
        ))}

        <label>
          報價時間
          <input name="quoteDate" type="date" value={state.quoteDate} onChange={(event) => setState({ ...state, quoteDate: event.target.value })} required />
        </label>

        <fieldset>
          <legend>第 3 項 轉正職費用</legend>
          <label className="check">
            <input
              type="radio"
              name="note3Mode"
              value="standard"
              checked={state.note3Mode === "standard"}
              onChange={() => setState({ ...state, note3Mode: "standard" })}
            />
            使用範本
          </label>
          {state.note3Mode === "standard" ? (
            <label>
              收取金額
              <input
                name="conversionFee"
                inputMode="numeric"
                value={state.conversionFee}
                placeholder="15000"
                onChange={(event) => setState({ ...state, conversionFee: event.target.value.replace(/[^\d]/g, "") })}
                required
              />
            </label>
          ) : null}
          <label className="check">
            <input
              type="radio"
              name="note3Mode"
              value="custom"
              checked={state.note3Mode === "custom"}
              onChange={() => setState({ ...state, note3Mode: "custom" })}
            />
            整段自填
          </label>
          {state.note3Mode === "custom" ? (
            <label>
              第 3 項內容
              <textarea
                name="note3Custom"
                value={state.note3Custom}
                maxLength={300}
                onChange={(event) => setState({ ...state, note3Custom: event.target.value })}
                required
              />
            </label>
          ) : null}
        </fieldset>

        <label>
          第 6 項 隔月入帳日
          <input
            name="paymentDay"
            inputMode="numeric"
            value={state.paymentDay}
            placeholder="10"
            onChange={(event) => setState({ ...state, paymentDay: event.target.value.replace(/[^\d]/g, "").slice(0, 2) })}
            required
          />
        </label>

        <fieldset>
          <legend>第 7 項 有薪假負擔</legend>
          <label className="check">
            <input
              type="radio"
              name="note7Mode"
              value="standard"
              checked={state.note7Mode === "standard"}
              onChange={() => setState({ ...state, note7Mode: "standard" })}
            />
            使用範本
          </label>
          {state.note7Mode === "standard" ? (
            <label>
              負擔單位
              <input
                name="paidLeaveBearer"
                value={state.paidLeaveBearer}
                maxLength={40}
                onChange={(event) => setState({ ...state, paidLeaveBearer: event.target.value })}
                required
              />
            </label>
          ) : null}
          <label className="check">
            <input
              type="radio"
              name="note7Mode"
              value="custom"
              checked={state.note7Mode === "custom"}
              onChange={() => setState({ ...state, note7Mode: "custom" })}
            />
            整段自填
          </label>
          {state.note7Mode === "custom" ? (
            <label>
              第 7 項內容
              <textarea
                name="note7Custom"
                value={state.note7Custom}
                maxLength={200}
                onChange={(event) => setState({ ...state, note7Custom: event.target.value })}
                required
              />
            </label>
          ) : null}
        </fieldset>

        <label>
          業務姓名
          <input name="salesName" value={state.salesName} onChange={(event) => setState({ ...state, salesName: event.target.value })} required maxLength={40} />
        </label>
        <div className="split">
          <label>
            公司電話
            <input name="salesPhone" value={state.salesPhone} onChange={(event) => setState({ ...state, salesPhone: event.target.value })} maxLength={40} />
          </label>
          <label>
            手機
            <input name="salesMobile" value={state.salesMobile} onChange={(event) => setState({ ...state, salesMobile: event.target.value })} maxLength={40} />
          </label>
        </div>

        <div className="actions">
          <button type="submit" disabled={pending}>
            {pending ? "處理中…" : mode === "create" ? "確認報價" : "儲存修改"}
          </button>
          {mode === "edit" && quotationId ? (
            <button
              type="button"
              className="danger"
              disabled={pending}
              onClick={() => {
                if (!window.confirm("確定刪除這張報價？")) return;
                startTransition(async () => {
                  const result = await removeQuotation(quotationId);
                  if (result?.error) setError(result.error);
                });
              }}
            >
              刪除
            </button>
          ) : null}
        </div>
        {mode === "create" ? <p className="hint">確認後會存檔，並可下載 Word 與 PDF。存檔後只有管理員能再改。</p> : null}
      </form>
      <div className="preview">
        <QuotationSheet quotation={preview} logoSrc="/logo.png" />
      </div>
    </div>
  );
}

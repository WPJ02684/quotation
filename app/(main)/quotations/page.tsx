import Link from "next/link";
import { formatTaipei, isoToRoc, isRealIsoDate } from "@/lib/dates";
import { listQuotations } from "@/lib/quotations";
import { jobSummary } from "@/lib/template";
import { listUsers } from "@/lib/users";

export const dynamic = "force-dynamic";

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function QuotationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const client = first(params.client).trim();
  const job = first(params.job).trim();
  const fromIso = first(params.from);
  const toIso = first(params.to);
  const creator = Number(first(params.creator));
  const quotations = listQuotations({
    client,
    job,
    from: isRealIsoDate(fromIso) ? isoToRoc(fromIso) : undefined,
    to: isRealIsoDate(toIso) ? isoToRoc(toIso) : undefined,
    creator: Number.isInteger(creator) && creator > 0 ? creator : undefined,
  });
  const users = listUsers();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>全部報價</h1>
          <p>登入後可查所有人的報價。已存紀錄只有管理員能改。</p>
        </div>
        <Link className="linkish" href="/quotations/new">
          新增報價
        </Link>
      </div>
      <form className="filters" action="/quotations">
        <label>
          客戶名稱
          <input name="client" defaultValue={client} />
        </label>
        <label>
          職稱
          <input name="job" defaultValue={job} />
        </label>
        <label>
          日期起
          <input type="date" name="from" defaultValue={fromIso} />
        </label>
        <label>
          日期迄
          <input type="date" name="to" defaultValue={toIso} />
        </label>
        <label>
          建立者
          <select name="creator" defaultValue={creator || ""}>
            <option value="">全部</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.displayName}
              </option>
            ))}
          </select>
        </label>
        <button type="submit">搜尋</button>
      </form>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>報價日期</th>
              <th>客戶</th>
              <th>服務類型</th>
              <th>職稱</th>
              <th>建立者</th>
              <th>建立時間</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {quotations.length === 0 ? (
              <tr>
                <td className="empty" colSpan={7}>
                  沒有符合的報價
                </td>
              </tr>
            ) : (
              quotations.map((quotation) => (
                <tr key={quotation.id}>
                  <td>{quotation.quoteDate}</td>
                  <td>{quotation.clientName}</td>
                  <td>{quotation.serviceTypes.join("、")}</td>
                  <td>{jobSummary(quotation.items)}</td>
                  <td>{quotation.creatorName}</td>
                  <td>{formatTaipei(quotation.createdAt)}</td>
                  <td>
                    <div className="row-links">
                      <Link href={`/quotations/${quotation.id}`}>查看</Link>
                      <a href={`/api/quotations/${quotation.id}/docx`}>Word</a>
                      <a href={`/api/quotations/${quotation.id}/pdf`}>PDF</a>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

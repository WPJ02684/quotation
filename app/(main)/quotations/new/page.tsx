import { redirect } from "next/navigation";
import QuotationForm from "@/components/QuotationForm";
import { getSession } from "@/lib/auth";
import { isoToRoc, todayIso } from "@/lib/dates";
import type { QuotationInput } from "@/lib/template";
import { getUserById } from "@/lib/users";

export const dynamic = "force-dynamic";

export default async function NewQuotationPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = getUserById(session.id);
  const today = todayIso();
  const initial: QuotationInput = {
    clientName: "",
    serviceTypes: ["短期人力派遣"],
    items: [{ jobTitle: "", rateRegular: 0, rateOt134: 0, rateOt167: 0, rateOt2: 0, rateOt267: 0 }],
    quoteDate: isoToRoc(today),
    note3Mode: "standard",
    conversionFee: 15000,
    note3Custom: "",
    paymentDay: 10,
    note7Mode: "standard",
    paidLeaveBearer: "要派公司",
    note7Custom: "",
    salesName: user?.displayName ?? session.displayName,
    salesPhone: user?.phone ?? "",
    salesMobile: user?.mobile ?? "",
  };
  return <QuotationForm mode="create" initial={initial} today={today} />;
}

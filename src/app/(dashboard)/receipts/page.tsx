import { getReceiptTransactionsAction } from "./actions";
import { ReceiptsClientView } from "@/components/receipts/ReceiptsClientView";

export const metadata = {
  title: "AEPS / UPI Receipt Analyzer — GCDS",
  description: "Analyze AEPS & UPI withdrawal receipts and manage WhatsApp SMS history",
};

export const dynamic = "force-dynamic";

export default async function ReceiptsAnalyzerPage() {
  const { transactions, summary } = await getReceiptTransactionsAction();

  return (
    <ReceiptsClientView
      initialTransactions={transactions}
      initialSummary={summary}
    />
  );
}

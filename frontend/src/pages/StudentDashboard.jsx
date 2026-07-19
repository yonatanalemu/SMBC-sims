import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import { myGrades, listPayments, initializePayment } from "../api/resources";

const STATUS_STYLE = {
  pending: "text-amber-600",
  paid: "text-emerald-600",
  failed: "text-red-600",
};

export default function StudentDashboard() {
  const [grades, setGrades] = useState([]);
  const [payments, setPayments] = useState([]);
  const [amount, setAmount] = useState("");
  const [payMsg, setPayMsg] = useState("");

  async function loadAll() {
    const [g, p] = await Promise.all([myGrades(), listPayments()]);
    setGrades(g);
    setPayments(p);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handlePay(e) {
    e.preventDefault();
    setPayMsg("");
    try {
      const result = await initializePayment(Number(amount));
      setPayMsg(
        `Payment initialized (ref: ${result.txRef}). Chapa checkout isn't live yet — this is a placeholder until the real API call is wired in.`
      );
      loadAll();
    } catch (err) {
      setPayMsg(err?.response?.data?.error || "Could not start the payment");
    }
  }

  return (
    <DashboardLayout>
      <Card title="Pay Fees with Chapa">
        <form onSubmit={handlePay} className="flex gap-2 mb-2">
          <input
            className="border rounded px-3 py-2 flex-1"
            type="number"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <button className="bg-slate-900 text-white rounded px-4 py-2 text-sm" type="submit">
            Pay with Chapa
          </button>
        </form>
        {payMsg && <p className="text-sm text-slate-600">{payMsg}</p>}
      </Card>

      <Card title="My Payments">
        <Table
          columns={[
            { key: "amount", label: "Amount" },
            { key: "method", label: "Method" },
            {
              key: "status",
              label: "Status",
              render: (row) => <span className={STATUS_STYLE[row.status]}>{row.status}</span>,
            },
            {
              key: "createdAt",
              label: "Date",
              render: (row) => new Date(row.createdAt).toLocaleDateString(),
            },
          ]}
          rows={payments}
          emptyLabel="No payments yet"
        />
      </Card>

      <Card title="My Grades">
        <Table
          columns={[
            { key: "course", label: "Course", render: (row) => row.course?.name },
            { key: "marks", label: "Marks" },
            { key: "gradeLetter", label: "Grade" },
            { key: "teacher", label: "Graded By", render: (row) => row.teacher?.username },
          ]}
          rows={grades}
          emptyLabel="No grades recorded yet"
        />
      </Card>
    </DashboardLayout>
  );
}

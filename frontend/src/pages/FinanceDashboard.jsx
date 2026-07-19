import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import { listStudents, setPaymentStatus } from "../api/resources";

export default function FinanceDashboard() {
  const [students, setStudents] = useState([]);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [msg, setMsg] = useState("");

  async function loadStudents() {
    setStudents(await listStudents());
  }

  useEffect(() => {
    loadStudents();
  }, []);

  async function handleToggle(student, newStatus) {
    setMsg("");
    try {
      await setPaymentStatus({
        studentId: student.id,
        status: newStatus,
        note: noteDrafts[student.id] || undefined,
      });
      loadStudents();
    } catch (err) {
      setMsg(err?.response?.data?.error || "Could not update payment status");
    }
  }

  return (
    <DashboardLayout>
      <p className="text-sm text-slate-500 mb-4">
        Chapa handles the real payment processing — this list is for marking a
        student's status directly (waivers, reconciliation, delayed
        settlements) since the school no longer accepts physical payment.
      </p>

      {msg && <p className="text-red-600 text-sm mb-4">{msg}</p>}

      <Card title="All Students — Payment Status">
        <Table
          columns={[
            { key: "username", label: "Student", render: (row) => row.user?.username },
            { key: "department", label: "Department", render: (row) => row.department?.name },
            {
              key: "paymentStatus",
              label: "Status",
              render: (row) => (
                <span className={row.paymentStatus === "paid" ? "text-emerald-600" : "text-amber-600"}>
                  {row.paymentStatus}
                </span>
              ),
            },
            {
              key: "note",
              label: "Note (optional)",
              render: (row) => (
                <input
                  className="border rounded px-2 py-1 text-sm w-40"
                  placeholder="reason for override"
                  value={noteDrafts[row.id] || ""}
                  onChange={(e) => setNoteDrafts({ ...noteDrafts, [row.id]: e.target.value })}
                />
              ),
            },
            {
              key: "actions",
              label: "",
              render: (row) => (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggle(row, "paid")}
                    className="text-emerald-600 text-sm hover:underline"
                  >
                    Mark Paid
                  </button>
                  <button
                    onClick={() => handleToggle(row, "pending")}
                    className="text-amber-600 text-sm hover:underline"
                  >
                    Mark Unpaid
                  </button>
                </div>
              ),
            },
          ]}
          rows={students}
          emptyLabel="No students registered yet"
        />
      </Card>
    </DashboardLayout>
  );
}

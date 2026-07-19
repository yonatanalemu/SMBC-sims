import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import {
  listDepartments,
  registerStudent,
  listStudentsForRegistrar,
  exportGradesCsv,
} from "../api/resources";

export default function RegistrarDashboard() {
  const [departments, setDepartments] = useState([]);
  const [students, setStudents] = useState([]);
  const [filterDept, setFilterDept] = useState("");

  const [form, setForm] = useState({ departmentId: "", fullName: "", email: "", currentSemester: 1 });
  const [issuedCredential, setIssuedCredential] = useState(null);
  const [error, setError] = useState("");

  async function loadDepartments() {
    setDepartments(await listDepartments());
  }

  async function loadStudents(departmentId) {
    setStudents(await listStudentsForRegistrar(departmentId || undefined));
  }

  useEffect(() => {
    loadDepartments();
    loadStudents();
  }, []);

  async function handleRegister(e) {
    e.preventDefault();
    setError("");
    setIssuedCredential(null);
    try {
      const result = await registerStudent(form);
      setIssuedCredential(result);
      setForm({ departmentId: "", fullName: "", email: "", currentSemester: 1 });
      loadStudents(filterDept);
    } catch (err) {
      setError(err?.response?.data?.error || "Could not register the student");
    }
  }

  return (
    <DashboardLayout>
      <Card title="Register Student">
        <form onSubmit={handleRegister} className="grid grid-cols-2 gap-3 mb-2">
          <select
            className="border rounded px-3 py-2"
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            required
          >
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <input
            className="border rounded px-3 py-2"
            type="number"
            min="1"
            placeholder="Current semester"
            value={form.currentSemester}
            onChange={(e) => setForm({ ...form, currentSemester: Number(e.target.value) })}
          />

          <input
            className="border rounded px-3 py-2"
            placeholder="Full name (for your reference)"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Email (optional for now)"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <button
            className="col-span-2 bg-slate-900 text-white rounded px-4 py-2 text-sm"
            type="submit"
          >
            Register Student
          </button>
        </form>

        {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

        {issuedCredential && (
          <div className="bg-emerald-50 border border-emerald-200 rounded p-4 text-sm">
            <p className="font-medium text-emerald-800 mb-1">Student registered — hand these off now:</p>
            <p>Username: <span className="font-mono">{issuedCredential.username}</span></p>
            <p>Temporary password: <span className="font-mono">{issuedCredential.tempPassword}</span></p>
            <p className="text-emerald-700 mt-1">
              This won't be shown again — email/SMS delivery isn't wired up yet.
            </p>
          </div>
        )}
      </Card>

      <Card
        title="Students"
        action={
          <select
            className="border rounded px-2 py-1 text-sm"
            value={filterDept}
            onChange={(e) => {
              setFilterDept(e.target.value);
              loadStudents(e.target.value);
            }}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        }
      >
        <Table
          columns={[
            { key: "username", label: "Username", render: (row) => row.user?.username },
            { key: "department", label: "Department", render: (row) => row.department?.name },
            { key: "currentSemester", label: "Semester" },
            { key: "paymentStatus", label: "Payment Status" },
          ]}
          rows={students}
          emptyLabel="No students registered yet"
        />
      </Card>
      <Card
        title="Approved Grades"
        action={
          <button
            onClick={() => exportGradesCsv(filterDept || undefined)}
            className="bg-slate-900 text-white rounded px-3 py-1.5 text-sm"
          >
            Download CSV
          </button>
        }
      >
        <p className="text-sm text-slate-500">
          Grades only appear here once a Department Head has approved them.
          Registrar has view/download access only — there's no edit capability
          on this data by design.
        </p>
      </Card>
    </DashboardLayout>
  );
}

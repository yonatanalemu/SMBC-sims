import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import { listExams, decideExam, pendingGrades, decideGrade } from "../api/resources";

const STATUS_STYLE = {
  draft: "text-slate-500",
  pending: "text-amber-600",
  approved: "text-emerald-600",
  rejected: "text-red-600",
};

export default function DeptHeadDashboard() {
  const [exams, setExams] = useState([]);
  const [gradesPending, setGradesPending] = useState([]);
  const [error, setError] = useState("");

  async function loadAll() {
    const [e, g] = await Promise.all([listExams(), pendingGrades()]);
    setExams(e);
    setGradesPending(g);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleExamDecision(id, decision) {
    setError("");
    try {
      await decideExam(id, decision);
      loadAll();
    } catch (err) {
      setError(err?.response?.data?.error || "Could not update this exam");
    }
  }

  async function handleGradeDecision(id, decision) {
    setError("");
    try {
      await decideGrade(id, decision);
      loadAll();
    } catch (err) {
      setError(err?.response?.data?.error || "Could not update this grade");
    }
  }

  const pendingExams = exams.filter((e) => e.status === "pending");
  const decidedExams = exams.filter((e) => e.status !== "pending");

  return (
    <DashboardLayout>
      {error && <p className="text-red-600 text-sm mb-4">{error}</p>}

      <Card title="Pending Grade Approvals">
        <Table
          columns={[
            { key: "student", label: "Student", render: (row) => row.student?.user?.username },
            { key: "course", label: "Course", render: (row) => row.course?.name },
            { key: "marks", label: "Marks" },
            { key: "gradeLetter", label: "Grade" },
            {
              key: "actions",
              label: "",
              render: (row) => (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleGradeDecision(row.id, "approved")}
                    className="text-emerald-600 text-sm hover:underline"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleGradeDecision(row.id, "rejected")}
                    className="text-red-600 text-sm hover:underline"
                  >
                    Reject
                  </button>
                </div>
              ),
            },
          ]}
          rows={gradesPending}
          emptyLabel="No grades waiting on approval — once approved, they're visible to the Registrar"
        />
      </Card>

      <Card title="Pending Exam Approval">
        <Table
          columns={[
            { key: "title", label: "Title" },
            { key: "course", label: "Course", render: (row) => row.course?.name },
            { key: "teacher", label: "Teacher", render: (row) => row.teacher?.username },
            {
              key: "actions",
              label: "",
              render: (row) => (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleExamDecision(row.id, "approved")}
                    className="text-emerald-600 text-sm hover:underline"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleExamDecision(row.id, "rejected")}
                    className="text-red-600 text-sm hover:underline"
                  >
                    Reject
                  </button>
                </div>
              ),
            },
          ]}
          rows={pendingExams}
          emptyLabel="No exams waiting on approval"
        />
      </Card>

      <Card title="Exam History — This Department">
        <Table
          columns={[
            { key: "title", label: "Title" },
            { key: "course", label: "Course", render: (row) => row.course?.name },
            { key: "teacher", label: "Teacher", render: (row) => row.teacher?.username },
            {
              key: "status",
              label: "Status",
              render: (row) => <span className={STATUS_STYLE[row.status]}>{row.status}</span>,
            },
          ]}
          rows={decidedExams}
          emptyLabel="No decided exams yet"
        />
      </Card>
    </DashboardLayout>
  );
}

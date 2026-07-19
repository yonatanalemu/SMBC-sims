import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import { listCourses, listStudents, submitExam, listExams, enterGrade } from "../api/resources";

const EXAM_STATUS_STYLE = {
  draft: "text-slate-500",
  pending: "text-amber-600",
  approved: "text-emerald-600",
  rejected: "text-red-600",
};

export default function TeacherDashboard() {
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);

  const [examForm, setExamForm] = useState({ title: "", courseId: "", fileUrl: "" });
  const [examMsg, setExamMsg] = useState("");

  const [gradeForm, setGradeForm] = useState({ studentId: "", courseId: "", marks: "", gradeLetter: "" });
  const [gradeMsg, setGradeMsg] = useState("");

  async function loadAll() {
    const [c, s, e] = await Promise.all([listCourses(), listStudents(), listExams()]);
    setCourses(c);
    setStudents(s);
    setExams(e);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleSubmitExam(e) {
    e.preventDefault();
    setExamMsg("");
    try {
      await submitExam(examForm);
      setExamForm({ title: "", courseId: "", fileUrl: "" });
      setExamMsg("Exam submitted — pending Department Head approval.");
      loadAll();
    } catch (err) {
      setExamMsg(err?.response?.data?.error || "Could not submit the exam");
    }
  }

  async function handleEnterGrade(e) {
    e.preventDefault();
    setGradeMsg("");
    try {
      await enterGrade({ ...gradeForm, marks: Number(gradeForm.marks) });
      setGradeMsg("Grade saved and sent to your Department Head for approval.");
      setGradeForm({ studentId: "", courseId: "", marks: "", gradeLetter: "" });
    } catch (err) {
      setGradeMsg(err?.response?.data?.error || "Could not save the grade");
    }
  }

  return (
    <DashboardLayout>
      <Card title="Submit Exam for Approval">
        <form onSubmit={handleSubmitExam} className="grid grid-cols-2 gap-3 mb-2">
          <input
            className="border rounded px-3 py-2"
            placeholder="Exam title"
            value={examForm.title}
            onChange={(e) => setExamForm({ ...examForm, title: e.target.value })}
            required
          />
          <select
            className="border rounded px-3 py-2"
            value={examForm.courseId}
            onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}
            required
          >
            <option value="">Select course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            className="border rounded px-3 py-2 col-span-2"
            placeholder="File link (upload storage not wired up yet — paste a link for now)"
            value={examForm.fileUrl}
            onChange={(e) => setExamForm({ ...examForm, fileUrl: e.target.value })}
          />
          <button className="col-span-2 bg-slate-900 text-white rounded px-4 py-2 text-sm" type="submit">
            Submit for Approval
          </button>
        </form>
        {examMsg && <p className="text-sm text-slate-600">{examMsg}</p>}
      </Card>

      <Card title="My Exams">
        <Table
          columns={[
            { key: "title", label: "Title" },
            { key: "course", label: "Course", render: (row) => row.course?.name },
            {
              key: "status",
              label: "Status",
              render: (row) => (
                <span className={EXAM_STATUS_STYLE[row.status]}>{row.status}</span>
              ),
            },
          ]}
          rows={exams}
          emptyLabel="No exams submitted yet"
        />
      </Card>

      <Card title="Enter Grade">
        <form onSubmit={handleEnterGrade} className="grid grid-cols-2 gap-3 mb-2">
          <select
            className="border rounded px-3 py-2"
            value={gradeForm.studentId}
            onChange={(e) => setGradeForm({ ...gradeForm, studentId: e.target.value })}
            required
          >
            <option value="">Select student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.user?.username}
              </option>
            ))}
          </select>
          <select
            className="border rounded px-3 py-2"
            value={gradeForm.courseId}
            onChange={(e) => setGradeForm({ ...gradeForm, courseId: e.target.value })}
            required
          >
            <option value="">Select course</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            className="border rounded px-3 py-2"
            type="number"
            placeholder="Marks"
            value={gradeForm.marks}
            onChange={(e) => setGradeForm({ ...gradeForm, marks: e.target.value })}
            required
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Grade letter (e.g. A)"
            value={gradeForm.gradeLetter}
            onChange={(e) => setGradeForm({ ...gradeForm, gradeLetter: e.target.value })}
          />
          <button className="col-span-2 bg-slate-900 text-white rounded px-4 py-2 text-sm" type="submit">
            Save Grade
          </button>
        </form>
        {gradeMsg && <p className="text-sm text-slate-600">{gradeMsg}</p>}
      </Card>
    </DashboardLayout>
  );
}

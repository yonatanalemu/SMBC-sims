import { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout";
import Card from "../components/Card";
import Table from "../components/Table";
import {
  listDepartments,
  createDepartment,
  deleteDepartment,
  createStaff,
  listCourses,
  createCourse,
  listStaff,
} from "../api/resources";

export default function AdminDashboard() {
  const [departments, setDepartments] = useState([]);
  const [newDeptName, setNewDeptName] = useState("");

  const [courses, setCourses] = useState([]);
  const [teachersInDept, setTeachersInDept] = useState([]);
  const [courseForm, setCourseForm] = useState({ name: "", departmentId: "", teacherId: "" });

  const [staffForm, setStaffForm] = useState({
    role: "teacher",
    departmentId: "",
    email: "",
    fullName: "",
  });
  const [issuedCredential, setIssuedCredential] = useState(null);
  const [error, setError] = useState("");

  async function loadDepartments() {
    setDepartments(await listDepartments());
  }

  async function loadCourses() {
    setCourses(await listCourses());
  }

  useEffect(() => {
    loadDepartments();
    loadCourses();
  }, []);

  async function handleAddCourse(e) {
    e.preventDefault();
    if (!courseForm.name.trim() || !courseForm.departmentId) return;
    await createCourse(courseForm);
    setCourseForm({ name: "", departmentId: "", teacherId: "" });
    setTeachersInDept([]);
    loadCourses();
  }

  async function handleCourseDeptChange(departmentId) {
    setCourseForm({ ...courseForm, departmentId, teacherId: "" });
    if (departmentId) {
      const staff = await listStaff({ departmentId, role: "teacher" });
      setTeachersInDept(staff);
    } else {
      setTeachersInDept([]);
    }
  }

  async function handleAddDepartment(e) {
    e.preventDefault();
    if (!newDeptName.trim()) return;
    await createDepartment(newDeptName.trim());
    setNewDeptName("");
    loadDepartments();
  }

  async function handleRemoveDepartment(id) {
    await deleteDepartment(id);
    loadDepartments();
  }

  async function handleCreateStaff(e) {
    e.preventDefault();
    setError("");
    setIssuedCredential(null);
    try {
      const result = await createStaff(staffForm);
      setIssuedCredential(result);
      setStaffForm({ role: "teacher", departmentId: "", email: "", fullName: "" });
    } catch (err) {
      setError(err?.response?.data?.error || "Could not create the account");
    }
  }

  return (
    <DashboardLayout>
      <Card title="Departments">
        <form onSubmit={handleAddDepartment} className="flex gap-2 mb-4">
          <input
            className="border rounded px-3 py-2 flex-1"
            placeholder="e.g. Accounting"
            value={newDeptName}
            onChange={(e) => setNewDeptName(e.target.value)}
          />
          <button className="bg-slate-900 text-white rounded px-4 py-2 text-sm" type="submit">
            Add Department
          </button>
        </form>

        <Table
          columns={[
            { key: "name", label: "Name" },
            {
              key: "actions",
              label: "",
              render: (row) => (
                <button
                  onClick={() => handleRemoveDepartment(row.id)}
                  className="text-red-600 text-sm hover:underline"
                >
                  Remove
                </button>
              ),
            },
          ]}
          rows={departments}
          emptyLabel="No departments yet — add one above"
        />
      </Card>

      <Card title="Courses">
        <form onSubmit={handleAddCourse} className="grid grid-cols-3 gap-2 mb-4">
          <input
            className="border rounded px-3 py-2"
            placeholder="Course name e.g. Anatomy I"
            value={courseForm.name}
            onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
          />
          <select
            className="border rounded px-3 py-2"
            value={courseForm.departmentId}
            onChange={(e) => handleCourseDeptChange(e.target.value)}
          >
            <option value="">Select department</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            className="border rounded px-3 py-2"
            value={courseForm.teacherId}
            onChange={(e) => setCourseForm({ ...courseForm, teacherId: e.target.value })}
            disabled={!courseForm.departmentId}
          >
            <option value="">Assign teacher (optional)</option>
            {teachersInDept.map((t) => (
              <option key={t.user.id} value={t.user.id}>
                {t.user.username}
              </option>
            ))}
          </select>
          <button className="col-span-3 bg-slate-900 text-white rounded px-4 py-2 text-sm" type="submit">
            Add Course
          </button>
        </form>

        <Table
          columns={[
            { key: "name", label: "Course" },
            { key: "dept", label: "Department", render: (row) => row.department?.name },
            {
              key: "teacher",
              label: "Assigned Teacher",
              render: (row) => row.teacher?.username || <span className="text-slate-400">unassigned</span>,
            },
          ]}
          rows={courses}
          emptyLabel="No courses yet — add one above"
        />
      </Card>

      <Card title="Create Staff Account (Registrar / Dept Head / Teacher)">
        <form onSubmit={handleCreateStaff} className="grid grid-cols-2 gap-3 mb-2">
          <select
            className="border rounded px-3 py-2"
            value={staffForm.role}
            onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
          >
            <option value="teacher">Teacher</option>
            <option value="dept_head">Department Head</option>
            <option value="registrar">Registrar</option>
          </select>

          <select
            className="border rounded px-3 py-2"
            value={staffForm.departmentId}
            onChange={(e) => setStaffForm({ ...staffForm, departmentId: e.target.value })}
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
            placeholder="Full name (for your reference)"
            value={staffForm.fullName}
            onChange={(e) => setStaffForm({ ...staffForm, fullName: e.target.value })}
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Email (optional for now)"
            value={staffForm.email}
            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
          />

          <button
            className="col-span-2 bg-slate-900 text-white rounded px-4 py-2 text-sm"
            type="submit"
          >
            Generate Account
          </button>
        </form>

        {error && <p className="text-red-600 text-sm mb-2">{error}</p>}

        {issuedCredential && (
          <div className="bg-emerald-50 border border-emerald-200 rounded p-4 text-sm">
            <p className="font-medium text-emerald-800 mb-1">Account created — hand these off now:</p>
            <p>Username: <span className="font-mono">{issuedCredential.username}</span></p>
            <p>Temporary password: <span className="font-mono">{issuedCredential.tempPassword}</span></p>
            <p className="text-emerald-700 mt-1">
              This won't be shown again — email/SMS delivery isn't wired up yet.
            </p>
          </div>
        )}
      </Card>
    </DashboardLayout>
  );
}

import api from "./client";

// --- Departments ---
export const listDepartments = () => api.get("/admin/departments").then((r) => r.data);
export const createDepartment = (name) =>
  api.post("/admin/departments", { name }).then((r) => r.data);
export const deleteDepartment = (id) => api.delete(`/admin/departments/${id}`).then((r) => r.data);

// --- Staff (Admin issues Registrar/Dept Head/Teacher credentials) ---
export const createStaff = (payload) => api.post("/admin/staff", payload).then((r) => r.data);
export const listStaff = (params) => api.get("/admin/staff", { params }).then((r) => r.data);

// --- Students (Registrar issues Student credentials) ---
export const registerStudent = (payload) =>
  api.post("/registrar/students", payload).then((r) => r.data);
export const listStudents = (departmentId) =>
  api.get("/students", { params: departmentId ? { departmentId } : {} }).then((r) => r.data);
export const listStudentsForRegistrar = (departmentId) =>
  api.get("/registrar/students", { params: departmentId ? { departmentId } : {} }).then((r) => r.data);

// --- Courses ---
export const listCourses = (departmentId) =>
  api.get("/courses", { params: departmentId ? { departmentId } : {} }).then((r) => r.data);
export const createCourse = (payload) => api.post("/courses", payload).then((r) => r.data);

// --- Exams ---
export const listExams = () => api.get("/exams").then((r) => r.data);
export const submitExam = (payload) => api.post("/exams", payload).then((r) => r.data);
export const decideExam = (id, decision) =>
  api.patch(`/exams/${id}/decision`, { decision }).then((r) => r.data);

// --- Grades ---
export const enterGrade = (payload) => api.post("/grades", payload).then((r) => r.data);
export const myGrades = () => api.get("/grades/me").then((r) => r.data);
export const gradesForStudent = (studentId) =>
  api.get(`/grades/student/${studentId}`).then((r) => r.data);
export const pendingGrades = () => api.get("/grades/pending").then((r) => r.data);
export const decideGrade = (id, decision) =>
  api.patch(`/grades/${id}/decision`, { decision }).then((r) => r.data);
export const exportGradesCsv = async (departmentId) => {
  const response = await api.get("/grades/export", {
    params: departmentId ? { departmentId } : {},
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "approved-grades.csv");
  document.body.appendChild(link);
  link.click();
  link.remove();
};

// --- Payments ---
export const initializePayment = (amount) =>
  api.post("/payments/initialize", { amount }).then((r) => r.data);
export const listPayments = () => api.get("/payments").then((r) => r.data);
export const setPaymentStatus = (payload) =>
  api.patch("/payments/status", payload).then((r) => r.data);

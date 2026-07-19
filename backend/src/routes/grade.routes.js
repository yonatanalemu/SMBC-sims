import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";

const router = Router();
router.use(authenticate);

// POST /grades  (teacher enters/updates a grade, scoped to their department's courses)
// Always resets to `pending` on write — including edits to an already-approved
// grade — so nothing reaches the Registrar without going back through Dept Head.
router.post("/", requireRole("teacher"), async (req, res) => {
  const { studentId, courseId, marks, gradeLetter } = req.body;

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return res.status(404).json({ error: "Course not found" });
  if (course.teacherId !== req.user.id) {
    return res.status(403).json({ error: "You are not the assigned teacher for this course" });
  }

  const grade = await prisma.grade.upsert({
    where: { studentId_courseId: { studentId, courseId } },
    update: { marks, gradeLetter, status: "pending", approvedById: null, teacherId: req.user.id },
    create: { studentId, courseId, marks, gradeLetter, status: "pending", teacherId: req.user.id },
  });

  res.status(201).json(grade);
});

// GET /grades/pending  (dept_head: their department's pending grades)
router.get("/pending", requireRole("dept_head", "admin"), async (req, res) => {
  const where = { status: "pending" };
  if (req.user.role === "dept_head") {
    where.course = { departmentId: req.user.departmentId };
  }

  const grades = await prisma.grade.findMany({
    where,
    include: {
      course: true,
      student: { include: { user: { select: { username: true } } } },
      teacher: { select: { username: true } },
    },
  });
  res.json(grades);
});

// PATCH /grades/:id/decision  (dept_head/admin approve or reject)
router.patch("/:id/decision", requireRole("dept_head", "admin"), async (req, res) => {
  const { decision } = req.body; // "approved" | "rejected"
  if (!["approved", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "decision must be approved or rejected" });
  }

  const grade = await prisma.grade.findUnique({ where: { id: req.params.id }, include: { course: true } });
  if (!grade) return res.status(404).json({ error: "Grade not found" });

  if (req.user.role === "dept_head" && grade.course.departmentId !== req.user.departmentId) {
    return res.status(403).json({ error: "Grade is outside your department" });
  }

  const updated = await prisma.grade.update({
    where: { id: req.params.id },
    data: { status: decision, approvedById: req.user.id },
  });
  res.json(updated);
});

// GET /grades/me  (student views their own APPROVED grades only)
router.get("/me", requireRole("student"), async (req, res) => {
  const student = await prisma.student.findUnique({ where: { userId: req.user.id } });
  const grades = await prisma.grade.findMany({
    where: { studentId: student.id, status: "approved" },
    include: { course: true, teacher: { select: { username: true } } },
  });
  res.json(grades);
});

// GET /grades/student/:studentId
// Registrar: approved-only, read/download access — there is intentionally no
// edit route for this role. Dept Head/Admin: full visibility for oversight.
router.get(
  "/student/:studentId",
  requireRole("registrar", "dept_head", "admin"),
  async (req, res) => {
    const student = await prisma.student.findUnique({ where: { id: req.params.studentId } });
    if (!student) return res.status(404).json({ error: "Student not found" });

    if (req.user.role === "dept_head" && student.departmentId !== req.user.departmentId) {
      return res.status(403).json({ error: "Student is outside your department" });
    }

    const where = { studentId: student.id };
    if (req.user.role === "registrar") where.status = "approved";

    const grades = await prisma.grade.findMany({
      where,
      include: { course: true },
    });
    res.json(grades);
  }
);

// GET /grades/export  (registrar/admin — CSV download of approved grades, view/download only)
router.get("/export", requireRole("registrar", "admin"), async (req, res) => {
  const { departmentId } = req.query;

  const grades = await prisma.grade.findMany({
    where: {
      status: "approved",
      ...(departmentId ? { course: { departmentId } } : {}),
    },
    include: {
      student: { include: { user: { select: { username: true } } } },
      course: { include: { department: true } },
      teacher: { select: { username: true } },
    },
  });

  const header = "student_username,department,course,teacher,marks,grade_letter\n";
  const rows = grades
    .map((g) =>
      [
        g.student.user.username,
        g.course.department.name,
        g.course.name,
        g.teacher.username,
        g.marks,
        g.gradeLetter || "",
      ].join(",")
    )
    .join("\n");

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=approved-grades.csv");
  res.send(header + rows);
});

export default router;

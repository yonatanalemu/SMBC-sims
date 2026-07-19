import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";

const router = Router();
router.use(authenticate);

// POST /exams  (teacher submits an exam for approval)
router.post("/", requireRole("teacher"), async (req, res) => {
  const { title, courseId, fileUrl } = req.body;

  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) return res.status(404).json({ error: "Course not found" });
  if (course.teacherId !== req.user.id) {
    return res.status(403).json({ error: "You are not the assigned teacher for this course" });
  }

  const exam = await prisma.exam.create({
    data: {
      title,
      courseId,
      fileUrl,
      teacherId: req.user.id,
      status: "pending",
    },
  });
  res.status(201).json(exam);
});

// GET /exams  (dept_head/admin: their department's exams; teacher: their own)
router.get("/", requireRole("dept_head", "admin", "teacher"), async (req, res) => {
  let where = {};

  if (req.user.role === "teacher") {
    where = { teacherId: req.user.id };
  } else if (req.user.role === "dept_head") {
    where = { course: { departmentId: req.user.departmentId } };
  }
  // admin: no filter, full visibility

  const exams = await prisma.exam.findMany({
    where,
    include: { course: true, teacher: { select: { username: true } } },
  });
  res.json(exams);
});

// PATCH /exams/:id/decision  (dept_head/admin approve or reject)
router.patch("/:id/decision", requireRole("dept_head", "admin"), async (req, res) => {
  const { decision } = req.body; // "approved" | "rejected"
  if (!["approved", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "decision must be approved or rejected" });
  }

  const exam = await prisma.exam.findUnique({ where: { id: req.params.id }, include: { course: true } });
  if (!exam) return res.status(404).json({ error: "Exam not found" });

  if (req.user.role === "dept_head" && exam.course.departmentId !== req.user.departmentId) {
    return res.status(403).json({ error: "Exam is outside your department" });
  }

  const updated = await prisma.exam.update({
    where: { id: req.params.id },
    data: { status: decision },
  });
  res.json(updated);
});

export default router;

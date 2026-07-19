import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";

const router = Router();
router.use(authenticate);

// POST /courses  (admin creates a course under a department, optionally assigning a teacher)
router.post("/", requireRole("admin"), async (req, res) => {
  const { name, departmentId, teacherId } = req.body;
  if (!name || !departmentId) {
    return res.status(400).json({ error: "name and departmentId are required" });
  }

  if (teacherId) {
    const teacherProfile = await prisma.staffProfile.findUnique({ where: { userId: teacherId } });
    if (!teacherProfile || teacherProfile.departmentId !== departmentId) {
      return res.status(400).json({ error: "Assigned teacher must belong to this department" });
    }
  }

  const course = await prisma.course.create({ data: { name, departmentId, teacherId } });
  res.status(201).json(course);
});

// PATCH /courses/:id/teacher  (admin (re)assigns a teacher to a course)
router.patch("/:id/teacher", requireRole("admin"), async (req, res) => {
  const { teacherId } = req.body;
  const course = await prisma.course.findUnique({ where: { id: req.params.id } });
  if (!course) return res.status(404).json({ error: "Course not found" });

  if (teacherId) {
    const teacherProfile = await prisma.staffProfile.findUnique({ where: { userId: teacherId } });
    if (!teacherProfile || teacherProfile.departmentId !== course.departmentId) {
      return res.status(400).json({ error: "Assigned teacher must belong to this department" });
    }
  }

  const updated = await prisma.course.update({ where: { id: req.params.id }, data: { teacherId } });
  res.json(updated);
});

// GET /courses
// teacher: only courses assigned to them. dept_head: their department's courses.
// admin/registrar/finance: all, or filter via ?departmentId=
router.get(
  "/",
  requireRole("admin", "registrar", "dept_head", "teacher", "finance"),
  async (req, res) => {
    let where;
    if (req.user.role === "teacher") {
      where = { teacherId: req.user.id };
    } else if (req.user.role === "dept_head") {
      where = { departmentId: req.user.departmentId };
    } else {
      where = req.query.departmentId ? { departmentId: req.query.departmentId } : undefined;
    }

    const courses = await prisma.course.findMany({
      where,
      include: { department: true, teacher: { select: { username: true } } },
    });
    res.json(courses);
  }
);

export default router;

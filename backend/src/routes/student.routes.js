import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";

const router = Router();
router.use(authenticate);

// GET /students  (teacher/dept_head: own department only; admin/registrar: all, or filter via ?departmentId=)
router.get(
  "/",
  requireRole("admin", "registrar", "dept_head", "teacher", "finance"),
  async (req, res) => {
    const scopedRoles = ["teacher", "dept_head"];
    const departmentId = scopedRoles.includes(req.user.role)
      ? req.user.departmentId
      : req.query.departmentId || undefined;

    const students = await prisma.student.findMany({
      where: departmentId ? { departmentId } : undefined,
      include: { user: { select: { username: true, email: true } }, department: true },
    });
    res.json(students);
  }
);

export default router;

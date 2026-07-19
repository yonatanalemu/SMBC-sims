import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";
import { hashPassword, generateTempPassword, generateUsername } from "../utils/auth.js";

const router = Router();
router.use(authenticate, requireRole("admin"));

const ROLE_PREFIX = { registrar: "reg", dept_head: "dh", teacher: "tea" };

// POST /admin/staff
// Creates a Registrar / Dept Head / Teacher, auto-generates username + temp
// password, and returns them so Admin can hand off or email them.
router.post("/staff", async (req, res) => {
  const { role, departmentId, fullName, email } = req.body;

  if (!["registrar", "dept_head", "teacher"].includes(role)) {
    return res.status(400).json({ error: "role must be registrar, dept_head, or teacher" });
  }
  if (!departmentId) {
    return res.status(400).json({ error: "departmentId is required" });
  }

  const count = await prisma.staffProfile.count();
  const username = generateUsername(ROLE_PREFIX[role], count + 1);
  const tempPassword = generateTempPassword(ROLE_PREFIX[role].toUpperCase());
  const passwordHash = await hashPassword(tempPassword);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      role,
      mustChangePassword: true,
      createdBy: req.user.id,
      staffProfile: { create: { departmentId } },
    },
    include: { staffProfile: true },
  });

  // TODO: wire an email provider here to send { username, tempPassword } to `email`
  // instead of returning the temp password in the response body once mail is set up.
  res.status(201).json({
    message: "Staff account created",
    username: user.username,
    tempPassword,
    role: user.role,
    departmentId: user.staffProfile.departmentId,
    fullNameNote: fullName || null,
  });
});

// POST /admin/departments
router.post("/departments", async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });

  const department = await prisma.department.create({ data: { name } });
  res.status(201).json(department);
});

// DELETE /admin/departments/:id
router.delete("/departments/:id", async (req, res) => {
  await prisma.department.delete({ where: { id: req.params.id } });
  res.json({ message: "Department removed" });
});

// GET /admin/departments
router.get("/departments", async (req, res) => {
  const departments = await prisma.department.findMany();
  res.json(departments);
});

// GET /admin/staff?departmentId=&role=  (list staff for management/assignment purposes)
router.get("/staff", async (req, res) => {
  const { departmentId, role } = req.query;

  const staff = await prisma.staffProfile.findMany({
    where: {
      ...(departmentId ? { departmentId } : {}),
      ...(role ? { user: { role } } : {}),
    },
    include: { user: { select: { id: true, username: true, role: true } }, department: true },
  });
  res.json(staff);
});

export default router;

import { Router } from "express";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";
import { hashPassword, generateTempPassword, generateUsername } from "../utils/auth.js";

const router = Router();
router.use(authenticate, requireRole("registrar", "admin"));

// POST /registrar/students
// Registers a student and auto-generates their username + temporary
// password — mirrors how Admin issues credentials to staff.
router.post("/students", async (req, res) => {
  const { departmentId, fullName, email, currentSemester } = req.body;

  if (!departmentId) {
    return res.status(400).json({ error: "departmentId is required" });
  }

  const count = await prisma.student.count();
  const username = generateUsername("std", count + 1);
  const tempPassword = generateTempPassword("STD");
  const passwordHash = await hashPassword(tempPassword);

  const user = await prisma.user.create({
    data: {
      username,
      email,
      passwordHash,
      role: "student",
      mustChangePassword: true,
      createdBy: req.user.id,
      studentProfile: {
        create: {
          departmentId,
          currentSemester: currentSemester || 1,
        },
      },
    },
    include: { studentProfile: true },
  });

  // TODO: wire an email/SMS provider to send { username, tempPassword } to the
  // student directly, same as the Admin staff-issuance flow.
  res.status(201).json({
    message: "Student registered",
    username: user.username,
    tempPassword,
    departmentId: user.studentProfile.departmentId,
    fullNameNote: fullName || null,
  });
});

// GET /registrar/students?departmentId=...
router.get("/students", async (req, res) => {
  const { departmentId } = req.query;
  const students = await prisma.student.findMany({
    where: departmentId ? { departmentId } : undefined,
    include: { user: { select: { username: true, email: true } }, department: true },
  });
  res.json(students);
});

export default router;

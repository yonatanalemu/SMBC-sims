import { Router } from "express";
import prisma from "../config/prisma.js";
import {
  comparePassword,
  hashPassword,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/auth.js";
import { authenticate } from "../middleware/rbac.js";

const router = Router();

// POST /auth/login
router.post("/login", async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  const user = await prisma.user.findUnique({
    where: { username },
    include: { staffProfile: true, studentProfile: true },
  });
  if (!user) return res.status(401).json({ error: "Invalid credentials" });

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) return res.status(401).json({ error: "Invalid credentials" });

  const departmentId =
    user.staffProfile?.departmentId || user.studentProfile?.departmentId || null;

  const payload = { id: user.id, role: user.role, departmentId };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  res.json({
    accessToken,
    refreshToken,
    mustChangePassword: user.mustChangePassword,
    user: { id: user.id, username: user.username, role: user.role, departmentId },
  });
});

// POST /auth/refresh
router.post("/refresh", (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ error: "refreshToken is required" });

  try {
    const payload = verifyRefreshToken(refreshToken);
    const accessToken = signAccessToken({
      id: payload.id,
      role: payload.role,
      departmentId: payload.departmentId,
    });
    res.json({ accessToken });
  } catch {
    res.status(401).json({ error: "Invalid or expired refresh token" });
  }
});

// POST /auth/change-password  (required on first login for issued accounts)
router.post("/change-password", authenticate, async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ error: "New password must be at least 8 characters" });
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash, mustChangePassword: false },
  });

  res.json({ message: "Password updated" });
});

export default router;

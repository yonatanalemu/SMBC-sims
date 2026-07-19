import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;
const ACCESS_TTL = process.env.ACCESS_TOKEN_TTL || "15m";
const REFRESH_TTL = process.env.REFRESH_TOKEN_TTL || "7d";

export async function hashPassword(plain) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(plain, salt);
}

export async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

// Payload should carry only what middleware needs: id, role, departmentId (if applicable)
export function signAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_TTL });
}

export function signRefreshToken(payload) {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_TTL });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, REFRESH_SECRET);
}

// Generates a readable temporary password, e.g. "Nur-4821-Xk"
export function generateTempPassword(prefix = "SMBC") {
  const num = Math.floor(1000 + Math.random() * 9000);
  const rand = Math.random().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${num}-${rand}`;
}

// Generates a username from role + a running number, e.g. "std-0001", "tea-0002"
export function generateUsername(rolePrefix, sequenceNumber) {
  return `${rolePrefix}-${String(sequenceNumber).padStart(4, "0")}`;
}

import { verifyAccessToken } from "../utils/auth.js";

/**
 * Verifies the JWT and attaches { id, role, departmentId } to req.user.
 * Every protected route sits behind this first.
 */
export function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Missing or malformed Authorization header" });
  }

  const token = header.split(" ")[1];
  try {
    const payload = verifyAccessToken(token);
    req.user = payload; // { id, role, departmentId }
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

/**
 * Restricts a route to a set of roles.
 * Usage: requireRole("admin", "registrar")
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Insufficient permissions for this action" });
    }
    next();
  };
}

/**
 * Enforces department scoping for roles that must not see other departments'
 * data (teacher, dept_head, student). Admin/Registrar/Finance bypass this —
 * Admin and Registrar operate across departments, Finance operates on
 * payments only and never touches academic data.
 *
 * Expects the target department id to be resolvable either from
 * req.params.departmentId or from a resource already loaded onto req
 * (e.g. req.course.departmentId) — pass a resolver function for the latter.
 */
export function scopeToDepartment(resolveDepartmentId = (req) => req.params.departmentId) {
  return (req, res, next) => {
    const scopedRoles = ["teacher", "dept_head", "student"];
    if (!scopedRoles.includes(req.user.role)) {
      return next(); // admin/registrar/finance are not department-scoped
    }

    const targetDeptId = resolveDepartmentId(req);
    if (!targetDeptId) {
      return res.status(400).json({ error: "Could not resolve department for this request" });
    }

    if (targetDeptId !== req.user.departmentId) {
      return res.status(403).json({ error: "Not authorized for this department" });
    }

    next();
  };
}

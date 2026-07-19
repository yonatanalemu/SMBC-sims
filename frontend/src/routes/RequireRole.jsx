import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wrap any dashboard route: <RequireRole roles={["admin"]}><AdminDashboard /></RequireRole>
export default function RequireRole({ roles, children }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  return children;
}

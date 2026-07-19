import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import smbcLogo from "../assets/smbc-logo.png";

const ROLE_ROUTES = {
  admin: "/admin",
  registrar: "/registrar",
  dept_head: "/dept-head",
  teacher: "/teacher",
  finance: "/finance",
  student: "/student",
};

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const data = await login(username, password);
      // TODO: if data.mustChangePassword, route to a forced password-reset
      // screen instead, before landing on the dashboard.
      navigate(ROLE_ROUTES[data.user.role] || "/login");
    } catch (err) {
      setError("Invalid username or password");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md w-80 overflow-hidden">
        <div className="bg-slate-900 px-8 py-6 flex flex-col items-center gap-2">
          <img src={smbcLogo} alt="SMBC" className="h-16 w-auto" />
          <p className="text-slate-300 text-xs text-center">
            Student Information Management System
          </p>
        </div>

        <div className="p-8 space-y-4">

        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
        />
        <input
          className="w-full border rounded px-3 py-2"
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className="text-red-600 text-sm">{error}</p>}

        <button className="w-full bg-slate-900 text-white rounded py-2" type="submit">
          Sign In
        </button>
        </div>
      </form>
    </div>
  );
}

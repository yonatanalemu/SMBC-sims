import { useAuth } from "../context/AuthContext";
import smbcLogo from "../assets/smbc-logo.png";

const ROLE_LABELS = {
  admin: "Admin",
  registrar: "Registrar",
  dept_head: "Department Head",
  teacher: "Teacher",
  finance: "Finance",
  student: "Student",
};

// Wraps every dashboard page: dark branded header (the logo is white/transparent,
// so it needs a dark background to actually be visible) + a slot for page content.
export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <img src={smbcLogo} alt="SMBC" className="h-10 w-auto" />
            <div>
              <p className="font-semibold leading-tight">Sitti Medical and Business College</p>
              <p className="text-xs text-slate-300 leading-tight">Student Information Management System</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="font-medium">{user?.username}</p>
              <p className="text-slate-300">{ROLE_LABELS[user?.role] || user?.role}</p>
            </div>
            <button
              onClick={logout}
              className="bg-slate-700 hover:bg-slate-600 rounded px-3 py-1.5 text-sm"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}

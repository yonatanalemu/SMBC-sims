import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import RequireRole from "./routes/RequireRole";

import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import RegistrarDashboard from "./pages/RegistrarDashboard";
import DeptHeadDashboard from "./pages/DeptHeadDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import FinanceDashboard from "./pages/FinanceDashboard";
import StudentDashboard from "./pages/StudentDashboard";
import Unauthorized from "./pages/Unauthorized";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          <Route
            path="/admin"
            element={<RequireRole roles={["admin"]}><AdminDashboard /></RequireRole>}
          />
          <Route
            path="/registrar"
            element={<RequireRole roles={["registrar", "admin"]}><RegistrarDashboard /></RequireRole>}
          />
          <Route
            path="/dept-head"
            element={<RequireRole roles={["dept_head"]}><DeptHeadDashboard /></RequireRole>}
          />
          <Route
            path="/teacher"
            element={<RequireRole roles={["teacher"]}><TeacherDashboard /></RequireRole>}
          />
          <Route
            path="/finance"
            element={<RequireRole roles={["finance"]}><FinanceDashboard /></RequireRole>}
          />
          <Route
            path="/student"
            element={<RequireRole roles={["student"]}><StudentDashboard /></RequireRole>}
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

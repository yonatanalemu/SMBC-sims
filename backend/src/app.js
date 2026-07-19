import express from "express";
import cors from "cors";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import registrarRoutes from "./routes/registrar.routes.js";
import examRoutes from "./routes/exam.routes.js";
import gradeRoutes from "./routes/grade.routes.js";
import paymentRoutes from "./routes/payment.routes.js";
import courseRoutes from "./routes/course.routes.js";
import studentRoutes from "./routes/student.routes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));

app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/registrar", registrarRoutes);
app.use("/exams", examRoutes);
app.use("/grades", gradeRoutes);
app.use("/payments", paymentRoutes);
app.use("/courses", courseRoutes);
app.use("/students", studentRoutes);

// Central error handler — keep last
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

export default app;

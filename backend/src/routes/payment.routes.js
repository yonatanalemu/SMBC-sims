import { Router } from "express";
import crypto from "crypto";
import prisma from "../config/prisma.js";
import { authenticate, requireRole } from "../middleware/rbac.js";

const router = Router();

// POST /payments/initialize  (student starts a Chapa payment)
router.post("/initialize", authenticate, requireRole("student"), async (req, res) => {
  const { amount } = req.body;

  const student = await prisma.student.findUnique({ where: { userId: req.user.id } });
  if (!student) return res.status(404).json({ error: "Student profile not found" });

  const txRef = `smbc-${student.id}-${Date.now()}`;

  const payment = await prisma.payment.create({
    data: {
      studentId: student.id,
      amount,
      method: "chapa",
      status: "pending",
      chapaTxRef: txRef,
    },
  });

  // TODO: call Chapa's initialize endpoint here with amount + txRef + callback URLs,
  // then return the resulting checkout_url to the frontend for redirect.
  res.status(201).json({
    message: "Payment initialized — redirect the student to Chapa's checkout_url",
    txRef,
    paymentId: payment.id,
  });
});

// POST /payments/webhook  (Chapa calls this after payment completes)
// NOT behind `authenticate` — Chapa is calling this, not a logged-in user.
// Signature verification replaces auth here.
router.post("/webhook", async (req, res) => {
  const signature = req.headers["chapa-signature"];
  const expected = crypto
    .createHmac("sha256", process.env.CHAPA_WEBHOOK_SECRET)
    .update(JSON.stringify(req.body))
    .digest("hex");

  if (signature !== expected) {
    return res.status(401).json({ error: "Invalid webhook signature" });
  }

  const { tx_ref, status } = req.body; // shape depends on Chapa's actual payload
  const payment = await prisma.payment.findUnique({ where: { chapaTxRef: tx_ref } });
  if (!payment) return res.status(404).json({ error: "Payment not found" });

  const newStatus = status === "success" ? "paid" : "failed";

  await prisma.$transaction([
    prisma.payment.update({ where: { id: payment.id }, data: { status: newStatus } }),
    prisma.student.update({
      where: { id: payment.studentId },
      data: { paymentStatus: newStatus === "paid" ? "paid" : "pending" },
    }),
  ]);

  res.json({ received: true });
});

// PATCH /payments/status  (Finance manually marks a student paid/unpaid —
// a reconciliation override, not a real transaction; the school no longer
// accepts physical payment, Chapa is the only real payment channel)
router.patch("/status", authenticate, requireRole("finance"), async (req, res) => {
  const { studentId, status, note } = req.body; // status: "paid" | "pending"
  if (!["paid", "pending"].includes(status)) {
    return res.status(400).json({ error: "status must be paid or pending" });
  }

  const student = await prisma.student.findUnique({ where: { id: studentId } });
  if (!student) return res.status(404).json({ error: "Student not found" });

  await prisma.$transaction([
    prisma.student.update({ where: { id: studentId }, data: { paymentStatus: status } }),
    prisma.payment.create({
      data: {
        studentId,
        method: "manual",
        status: status === "paid" ? "paid" : "failed",
        note: note || null,
        verifiedById: req.user.id,
      },
    }),
  ]);

  res.json({ message: "Payment status updated" });
});

// GET /payments  (Finance: all payments; Student: their own)
router.get("/", authenticate, requireRole("finance", "student"), async (req, res) => {
  let where = {};
  if (req.user.role === "student") {
    const student = await prisma.student.findUnique({ where: { userId: req.user.id } });
    where = { studentId: student.id };
  }

  const payments = await prisma.payment.findMany({
    where,
    include: { student: { include: { user: { select: { username: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(payments);
});

export default router;

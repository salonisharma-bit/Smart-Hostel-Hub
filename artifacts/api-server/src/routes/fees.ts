import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, feesTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListFeesQueryParams,
  CreateFeeBody,
  GetFeeParams,
  GetFeeResponse,
  PayFeeParams,
  PayFeeBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function feeWithStudent(fee: typeof feesTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(eq(studentsTable.id, fee.studentId));
  return {
    ...fee,
    amount: Number(fee.amount),
    paidAmount: Number(fee.paidAmount),
    fine: Number(fee.fine),
    studentName: student?.name ?? "",
    rollNumber: student?.rollNumber ?? "",
  };
}

router.get("/fees", async (req, res): Promise<void> => {
  const query = ListFeesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let fees = await db.select().from(feesTable).orderBy(feesTable.createdAt);

  if (query.data.studentId) {
    fees = fees.filter((f) => f.studentId === query.data.studentId);
  }
  if (query.data.status) {
    fees = fees.filter((f) => f.status === query.data.status);
  }
  if (query.data.month) {
    fees = fees.filter((f) => f.month === query.data.month);
  }

  const result = await Promise.all(fees.map(feeWithStudent));
  res.json(result);
});

router.post("/fees", async (req, res): Promise<void> => {
  const parsed = CreateFeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [fee] = await db.insert(feesTable).values({
    studentId: parsed.data.studentId,
    amount: String(parsed.data.amount),
    fine: String(parsed.data.fine ?? 0),
    dueDate: parsed.data.dueDate,
    month: parsed.data.month,
    description: parsed.data.description ?? null,
  }).returning();

  await db.insert(activityTable).values({
    type: "fee",
    message: `Fee of ₹${parsed.data.amount} generated for ${student.name}`,
  });

  res.status(201).json(await feeWithStudent(fee));
});

router.get("/fees/:id", async (req, res): Promise<void> => {
  const params = GetFeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [fee] = await db.select().from(feesTable).where(eq(feesTable.id, params.data.id));
  if (!fee) {
    res.status(404).json({ error: "Fee record not found" });
    return;
  }

  res.json(await feeWithStudent(fee));
});

router.post("/fees/:id/pay", async (req, res): Promise<void> => {
  const params = PayFeeParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = PayFeeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db.select().from(feesTable).where(eq(feesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Fee record not found" });
    return;
  }

  const receiptNumber = `RCP-${Date.now()}`;
  const [fee] = await db.update(feesTable).set({
    paidAmount: String(parsed.data.paidAmount),
    paidDate: parsed.data.paidDate,
    status: "paid",
    receiptNumber,
  }).where(eq(feesTable.id, params.data.id)).returning();

  const [student] = await db.select({ name: studentsTable.name })
    .from(studentsTable)
    .where(eq(studentsTable.id, fee.studentId));

  await db.insert(activityTable).values({
    type: "fee",
    message: `Fee payment of ₹${parsed.data.paidAmount} received from ${student?.name ?? "Unknown"}`,
  });

  res.json(await feeWithStudent(fee));
});

export default router;

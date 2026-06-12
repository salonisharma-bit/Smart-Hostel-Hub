import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, messTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListMessRecordsQueryParams,
  CreateMessRecordBody,
  UpdateMessRecordParams,
  UpdateMessRecordBody,
  UpdateMessRecordResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function messWithStudent(m: typeof messTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(eq(studentsTable.id, m.studentId));
  return {
    ...m,
    monthlyCharge: Number(m.monthlyCharge),
    studentName: student?.name ?? "",
    rollNumber: student?.rollNumber ?? "",
  };
}

router.get("/mess", async (req, res): Promise<void> => {
  const query = ListMessRecordsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let records = await db.select().from(messTable).orderBy(messTable.createdAt);

  if (query.data.studentId) {
    records = records.filter((r) => r.studentId === query.data.studentId);
  }
  if (query.data.month) {
    records = records.filter((r) => r.month === query.data.month);
  }

  const result = await Promise.all(records.map(messWithStudent));
  res.json(result);
});

router.post("/mess", async (req, res): Promise<void> => {
  const parsed = CreateMessRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [record] = await db.insert(messTable).values({
    studentId: parsed.data.studentId,
    month: parsed.data.month,
    monthlyCharge: String(parsed.data.monthlyCharge),
    mealsConsumed: parsed.data.mealsConsumed ?? 0,
    specialRequests: parsed.data.specialRequests ?? null,
    status: parsed.data.status ?? "active",
  }).returning();

  await db.insert(activityTable).values({
    type: "mess",
    message: `Mess record created for ${student.name} - ${parsed.data.month}`,
  });

  res.status(201).json(await messWithStudent(record));
});

router.patch("/mess/:id", async (req, res): Promise<void> => {
  const params = UpdateMessRecordParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateMessRecordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.mealsConsumed !== undefined) updateData.mealsConsumed = parsed.data.mealsConsumed;
  if (parsed.data.specialRequests !== undefined) updateData.specialRequests = parsed.data.specialRequests;
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;

  const [record] = await db.update(messTable).set(updateData).where(eq(messTable.id, params.data.id)).returning();
  if (!record) {
    res.status(404).json({ error: "Mess record not found" });
    return;
  }

  res.json(UpdateMessRecordResponse.parse(await messWithStudent(record)));
});

export default router;

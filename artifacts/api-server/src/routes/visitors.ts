import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, visitorsTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListVisitorsQueryParams,
  CreateVisitorBody,
  GetVisitorParams,
  GetVisitorResponse,
  UpdateVisitorParams,
  UpdateVisitorBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function visitorWithStudent(v: typeof visitorsTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name })
    .from(studentsTable)
    .where(eq(studentsTable.id, v.studentId));
  return { ...v, studentName: student?.name ?? "" };
}

router.get("/visitors", async (req, res): Promise<void> => {
  const query = ListVisitorsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let visitors = await db.select().from(visitorsTable).orderBy(visitorsTable.createdAt);

  if (query.data.studentId) {
    visitors = visitors.filter((v) => v.studentId === query.data.studentId);
  }
  if (query.data.status) {
    visitors = visitors.filter((v) => v.status === query.data.status);
  }
  if (query.data.date) {
    visitors = visitors.filter((v) => v.visitDate === query.data.date);
  }

  const result = await Promise.all(visitors.map(visitorWithStudent));
  res.json(result);
});

router.post("/visitors", async (req, res): Promise<void> => {
  const parsed = CreateVisitorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [visitor] = await db.insert(visitorsTable).values({
    name: parsed.data.name,
    phone: parsed.data.phone,
    relationship: parsed.data.relationship,
    studentId: parsed.data.studentId,
    purpose: parsed.data.purpose,
    visitDate: parsed.data.visitDate,
    idType: parsed.data.idType ?? null,
    idNumber: parsed.data.idNumber ?? null,
    status: "pending",
  }).returning();

  await db.insert(activityTable).values({
    type: "visitor",
    message: `Visitor ${visitor.name} registered to meet ${student.name}`,
  });

  res.status(201).json(await visitorWithStudent(visitor));
});

router.get("/visitors/:id", async (req, res): Promise<void> => {
  const params = GetVisitorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [visitor] = await db.select().from(visitorsTable).where(eq(visitorsTable.id, params.data.id));
  if (!visitor) {
    res.status(404).json({ error: "Visitor not found" });
    return;
  }

  res.json(await visitorWithStudent(visitor));
});

router.patch("/visitors/:id", async (req, res): Promise<void> => {
  const params = UpdateVisitorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateVisitorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.checkInTime !== undefined) updateData.checkInTime = parsed.data.checkInTime;
  if (parsed.data.checkOutTime !== undefined) updateData.checkOutTime = parsed.data.checkOutTime;

  const [visitor] = await db.update(visitorsTable).set(updateData).where(eq(visitorsTable.id, params.data.id)).returning();
  if (!visitor) {
    res.status(404).json({ error: "Visitor not found" });
    return;
  }

  if (parsed.data.status === "checked_in" || parsed.data.status === "checked_out") {
    const [student] = await db.select({ name: studentsTable.name })
      .from(studentsTable).where(eq(studentsTable.id, visitor.studentId));
    await db.insert(activityTable).values({
      type: "visitor",
      message: `Visitor ${visitor.name} ${parsed.data.status === "checked_in" ? "checked in to see" : "checked out from meeting"} ${student?.name ?? ""}`,
    });
  }

  res.json(await visitorWithStudent(visitor));
});

export default router;

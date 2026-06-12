import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, complaintsTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListComplaintsQueryParams,
  CreateComplaintBody,
  GetComplaintParams,
  GetComplaintResponse,
  UpdateComplaintParams,
  UpdateComplaintBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function complaintWithStudent(c: typeof complaintsTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(eq(studentsTable.id, c.studentId));
  return { ...c, studentName: student?.name ?? "", rollNumber: student?.rollNumber ?? "" };
}

router.get("/complaints", async (req, res): Promise<void> => {
  const query = ListComplaintsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let complaints = await db.select().from(complaintsTable).orderBy(complaintsTable.createdAt);

  if (query.data.studentId) {
    complaints = complaints.filter((c) => c.studentId === query.data.studentId);
  }
  if (query.data.status) {
    complaints = complaints.filter((c) => c.status === query.data.status);
  }
  if (query.data.category) {
    complaints = complaints.filter((c) => c.category === query.data.category);
  }

  const result = await Promise.all(complaints.map(complaintWithStudent));
  res.json(result);
});

router.post("/complaints", async (req, res): Promise<void> => {
  const parsed = CreateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [complaint] = await db.insert(complaintsTable).values({
    studentId: parsed.data.studentId,
    title: parsed.data.title,
    description: parsed.data.description,
    category: parsed.data.category,
  }).returning();

  await db.insert(activityTable).values({
    type: "complaint",
    message: `New ${parsed.data.category} complaint filed by ${student.name}: "${parsed.data.title}"`,
  });

  res.status(201).json(await complaintWithStudent(complaint));
});

router.get("/complaints/:id", async (req, res): Promise<void> => {
  const params = GetComplaintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [complaint] = await db.select().from(complaintsTable).where(eq(complaintsTable.id, params.data.id));
  if (!complaint) {
    res.status(404).json({ error: "Complaint not found" });
    return;
  }

  res.json(await complaintWithStudent(complaint));
});

router.patch("/complaints/:id", async (req, res): Promise<void> => {
  const params = UpdateComplaintParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateComplaintBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) {
    updateData.status = parsed.data.status;
    if (parsed.data.status === "resolved" || parsed.data.status === "closed") {
      updateData.resolvedAt = new Date();
    }
  }
  if (parsed.data.resolution !== undefined) updateData.resolution = parsed.data.resolution;

  const [complaint] = await db.update(complaintsTable).set(updateData).where(eq(complaintsTable.id, params.data.id)).returning();
  if (!complaint) {
    res.status(404).json({ error: "Complaint not found" });
    return;
  }

  if (parsed.data.status === "resolved") {
    const [student] = await db.select({ name: studentsTable.name })
      .from(studentsTable).where(eq(studentsTable.id, complaint.studentId));
    await db.insert(activityTable).values({
      type: "complaint",
      message: `Complaint "${complaint.title}" by ${student?.name ?? ""} resolved`,
    });
  }

  res.json(await complaintWithStudent(complaint));
});

export default router;

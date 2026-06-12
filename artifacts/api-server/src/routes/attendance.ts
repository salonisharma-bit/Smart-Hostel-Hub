import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, attendanceTable, leavesTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListAttendanceQueryParams,
  MarkAttendanceBody,
  UpdateAttendanceParams,
  UpdateAttendanceBody,
  UpdateAttendanceResponse,
  ListLeavesQueryParams,
  CreateLeaveBody,
  ApproveLeaveParams,
  ApproveLeaveBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function attendanceWithStudent(rec: typeof attendanceTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(eq(studentsTable.id, rec.studentId));
  return { ...rec, studentName: student?.name ?? "", rollNumber: student?.rollNumber ?? "" };
}

async function leaveWithStudent(rec: typeof leavesTable.$inferSelect) {
  const [student] = await db.select({ name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(eq(studentsTable.id, rec.studentId));
  return { ...rec, studentName: student?.name ?? "", rollNumber: student?.rollNumber ?? "" };
}

router.get("/attendance", async (req, res): Promise<void> => {
  const query = ListAttendanceQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let records = await db.select().from(attendanceTable).orderBy(attendanceTable.date);

  if (query.data.studentId) {
    records = records.filter((r) => r.studentId === query.data.studentId);
  }
  if (query.data.date) {
    records = records.filter((r) => r.date === query.data.date);
  }
  if (query.data.status) {
    records = records.filter((r) => r.status === query.data.status);
  }

  const result = await Promise.all(records.map(attendanceWithStudent));
  res.json(result);
});

router.post("/attendance", async (req, res): Promise<void> => {
  const parsed = MarkAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [record] = await db.insert(attendanceTable).values({
    studentId: parsed.data.studentId,
    date: parsed.data.date,
    status: parsed.data.status,
    inTime: parsed.data.inTime ?? null,
    outTime: parsed.data.outTime ?? null,
    remarks: parsed.data.remarks ?? null,
  }).returning();

  res.status(201).json(await attendanceWithStudent(record));
});

router.patch("/attendance/:id", async (req, res): Promise<void> => {
  const params = UpdateAttendanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateAttendanceBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [record] = await db.update(attendanceTable).set(parsed.data).where(eq(attendanceTable.id, params.data.id)).returning();
  if (!record) {
    res.status(404).json({ error: "Attendance record not found" });
    return;
  }

  res.json(UpdateAttendanceResponse.parse(await attendanceWithStudent(record)));
});

// Leaves
router.get("/leaves", async (req, res): Promise<void> => {
  const query = ListLeavesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let records = await db.select().from(leavesTable).orderBy(leavesTable.createdAt);

  if (query.data.studentId) {
    records = records.filter((r) => r.studentId === query.data.studentId);
  }
  if (query.data.status) {
    records = records.filter((r) => r.status === query.data.status);
  }

  const result = await Promise.all(records.map(leaveWithStudent));
  res.json(result);
});

router.post("/leaves", async (req, res): Promise<void> => {
  const parsed = CreateLeaveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [leave] = await db.insert(leavesTable).values({
    studentId: parsed.data.studentId,
    fromDate: parsed.data.fromDate,
    toDate: parsed.data.toDate,
    reason: parsed.data.reason,
  }).returning();

  await db.insert(activityTable).values({
    type: "attendance",
    message: `Leave request submitted by ${student.name} (${parsed.data.fromDate} to ${parsed.data.toDate})`,
  });

  res.status(201).json(await leaveWithStudent(leave));
});

router.post("/leaves/:id/approve", async (req, res): Promise<void> => {
  const params = ApproveLeaveParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ApproveLeaveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [leave] = await db.update(leavesTable).set({
    status: parsed.data.status,
    remarks: parsed.data.remarks ?? null,
  }).where(eq(leavesTable.id, params.data.id)).returning();

  if (!leave) {
    res.status(404).json({ error: "Leave request not found" });
    return;
  }

  res.json(await leaveWithStudent(leave));
});

export default router;

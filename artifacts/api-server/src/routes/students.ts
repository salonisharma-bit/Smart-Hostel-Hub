import { Router, type IRouter } from "express";
import { eq, ilike, or } from "drizzle-orm";
import { db, studentsTable, roomsTable, activityTable } from "@workspace/db";
import {
  ListStudentsQueryParams,
  CreateStudentBody,
  GetStudentParams,
  GetStudentResponse,
  UpdateStudentParams,
  UpdateStudentBody,
  DeleteStudentParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/students", async (req, res): Promise<void> => {
  const query = ListStudentsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  let students = await db
    .select({
      id: studentsTable.id,
      name: studentsTable.name,
      rollNumber: studentsTable.rollNumber,
      email: studentsTable.email,
      phone: studentsTable.phone,
      course: studentsTable.course,
      year: studentsTable.year,
      status: studentsTable.status,
      roomId: studentsTable.roomId,
      guardianName: studentsTable.guardianName,
      guardianPhone: studentsTable.guardianPhone,
      address: studentsTable.address,
      joinDate: studentsTable.joinDate,
      createdAt: studentsTable.createdAt,
      roomNumber: roomsTable.number,
    })
    .from(studentsTable)
    .leftJoin(roomsTable, eq(studentsTable.roomId, roomsTable.id))
    .orderBy(studentsTable.name);

  if (query.data.search) {
    const s = query.data.search.toLowerCase();
    students = students.filter(
      (st) =>
        st.name.toLowerCase().includes(s) ||
        st.rollNumber.toLowerCase().includes(s) ||
        st.email.toLowerCase().includes(s)
    );
  }

  if (query.data.status) {
    students = students.filter((st) => st.status === query.data.status);
  }

  res.json(students);
});

router.post("/students", async (req, res): Promise<void> => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.insert(studentsTable).values({
    name: parsed.data.name,
    rollNumber: parsed.data.rollNumber,
    email: parsed.data.email,
    phone: parsed.data.phone,
    course: parsed.data.course,
    year: parsed.data.year,
    guardianName: parsed.data.guardianName ?? null,
    guardianPhone: parsed.data.guardianPhone ?? null,
    address: parsed.data.address ?? null,
    joinDate: parsed.data.joinDate,
  }).returning();

  await db.insert(activityTable).values({
    type: "student",
    message: `New student registered: ${student.name} (${student.rollNumber})`,
  });

  res.status(201).json({ ...student, roomNumber: null });
});

router.get("/students/:id", async (req, res): Promise<void> => {
  const params = GetStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [student] = await db
    .select({
      id: studentsTable.id,
      name: studentsTable.name,
      rollNumber: studentsTable.rollNumber,
      email: studentsTable.email,
      phone: studentsTable.phone,
      course: studentsTable.course,
      year: studentsTable.year,
      status: studentsTable.status,
      roomId: studentsTable.roomId,
      guardianName: studentsTable.guardianName,
      guardianPhone: studentsTable.guardianPhone,
      address: studentsTable.address,
      joinDate: studentsTable.joinDate,
      createdAt: studentsTable.createdAt,
      roomNumber: roomsTable.number,
    })
    .from(studentsTable)
    .leftJoin(roomsTable, eq(studentsTable.roomId, roomsTable.id))
    .where(eq(studentsTable.id, params.data.id));

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.json(GetStudentResponse.parse(student));
});

router.patch("/students/:id", async (req, res): Promise<void> => {
  const params = UpdateStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db
    .update(studentsTable)
    .set(parsed.data)
    .where(eq(studentsTable.id, params.data.id))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [full] = await db
    .select({
      id: studentsTable.id,
      name: studentsTable.name,
      rollNumber: studentsTable.rollNumber,
      email: studentsTable.email,
      phone: studentsTable.phone,
      course: studentsTable.course,
      year: studentsTable.year,
      status: studentsTable.status,
      roomId: studentsTable.roomId,
      guardianName: studentsTable.guardianName,
      guardianPhone: studentsTable.guardianPhone,
      address: studentsTable.address,
      joinDate: studentsTable.joinDate,
      createdAt: studentsTable.createdAt,
      roomNumber: roomsTable.number,
    })
    .from(studentsTable)
    .leftJoin(roomsTable, eq(studentsTable.roomId, roomsTable.id))
    .where(eq(studentsTable.id, params.data.id));

  res.json(full);
});

router.delete("/students/:id", async (req, res): Promise<void> => {
  const params = DeleteStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [student] = await db
    .delete(studentsTable)
    .where(eq(studentsTable.id, params.data.id))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;

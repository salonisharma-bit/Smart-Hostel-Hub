import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, roomsTable, studentsTable, activityTable } from "@workspace/db";
import {
  ListRoomsQueryParams,
  CreateRoomBody,
  GetRoomParams,
  GetRoomResponse,
  UpdateRoomParams,
  UpdateRoomBody,
  AllocateRoomParams,
  AllocateRoomBody,
  TransferRoomParams,
  TransferRoomBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getRoomWithOccupants(roomId: number) {
  const room = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.id, roomId));

  if (!room[0]) return null;

  const occupants = await db
    .select({ id: studentsTable.id, name: studentsTable.name, rollNumber: studentsTable.rollNumber })
    .from(studentsTable)
    .where(and(eq(studentsTable.roomId, roomId), eq(studentsTable.status, "active")));

  return {
    ...room[0],
    monthlyRent: Number(room[0].monthlyRent),
    occupants,
  };
}

router.get("/rooms", async (req, res): Promise<void> => {
  const query = ListRoomsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const rooms = await db.select().from(roomsTable).orderBy(roomsTable.number);

  let filtered = rooms;
  if (query.data.status) {
    filtered = filtered.filter((r) => r.status === query.data.status);
  }
  if (query.data.type) {
    filtered = filtered.filter((r) => r.type === query.data.type);
  }

  const result = await Promise.all(
    filtered.map(async (room) => {
      const occupants = await db
        .select({ id: studentsTable.id, name: studentsTable.name, rollNumber: studentsTable.rollNumber })
        .from(studentsTable)
        .where(and(eq(studentsTable.roomId, room.id), eq(studentsTable.status, "active")));
      return { ...room, monthlyRent: Number(room.monthlyRent), occupants };
    })
  );

  res.json(result);
});

router.post("/rooms", async (req, res): Promise<void> => {
  const parsed = CreateRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [room] = await db.insert(roomsTable).values({
    number: parsed.data.number,
    floor: parsed.data.floor,
    type: parsed.data.type,
    capacity: parsed.data.capacity,
    monthlyRent: String(parsed.data.monthlyRent),
    amenities: parsed.data.amenities ?? null,
  }).returning();

  await db.insert(activityTable).values({
    type: "room",
    message: `New room created: Room ${room.number} (${room.type})`,
  });

  res.status(201).json({ ...room, monthlyRent: Number(room.monthlyRent), occupants: [] });
});

router.get("/rooms/:id", async (req, res): Promise<void> => {
  const params = GetRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const room = await getRoomWithOccupants(params.data.id);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  res.json(room);
});

router.patch("/rooms/:id", async (req, res): Promise<void> => {
  const params = UpdateRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
  if (parsed.data.monthlyRent !== undefined) updateData.monthlyRent = String(parsed.data.monthlyRent);
  if (parsed.data.amenities !== undefined) updateData.amenities = parsed.data.amenities;

  await db.update(roomsTable).set(updateData).where(eq(roomsTable.id, params.data.id));

  const room = await getRoomWithOccupants(params.data.id);
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  res.json(room);
});

router.post("/rooms/:id/allocate", async (req, res): Promise<void> => {
  const params = AllocateRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = AllocateRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [room] = await db.select().from(roomsTable).where(eq(roomsTable.id, params.data.id));
  if (!room) {
    res.status(404).json({ error: "Room not found" });
    return;
  }

  if (room.occupancy >= room.capacity) {
    res.status(400).json({ error: "Room is at full capacity" });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  await db.update(studentsTable).set({ roomId: params.data.id }).where(eq(studentsTable.id, parsed.data.studentId));
  const newOccupancy = room.occupancy + 1;
  const newStatus = newOccupancy >= room.capacity ? "occupied" : "available";
  await db.update(roomsTable).set({ occupancy: newOccupancy, status: newStatus }).where(eq(roomsTable.id, params.data.id));

  await db.insert(activityTable).values({
    type: "room",
    message: `${student.name} allocated to Room ${room.number}`,
  });

  const result = await getRoomWithOccupants(params.data.id);
  res.json(result);
});

router.post("/rooms/:id/transfer", async (req, res): Promise<void> => {
  const params = TransferRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = TransferRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, parsed.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const [newRoom] = await db.select().from(roomsTable).where(eq(roomsTable.id, parsed.data.newRoomId));
  if (!newRoom) {
    res.status(404).json({ error: "New room not found" });
    return;
  }

  if (newRoom.occupancy >= newRoom.capacity) {
    res.status(400).json({ error: "Target room is at full capacity" });
    return;
  }

  // Vacate old room
  if (student.roomId) {
    const [oldRoom] = await db.select().from(roomsTable).where(eq(roomsTable.id, student.roomId));
    if (oldRoom) {
      const oldOcc = Math.max(0, oldRoom.occupancy - 1);
      await db.update(roomsTable).set({
        occupancy: oldOcc,
        status: oldOcc === 0 ? "available" : "available",
      }).where(eq(roomsTable.id, student.roomId));
    }
  }

  // Assign new room
  await db.update(studentsTable).set({ roomId: parsed.data.newRoomId }).where(eq(studentsTable.id, parsed.data.studentId));
  const newOcc = newRoom.occupancy + 1;
  await db.update(roomsTable).set({
    occupancy: newOcc,
    status: newOcc >= newRoom.capacity ? "occupied" : "available",
  }).where(eq(roomsTable.id, parsed.data.newRoomId));

  await db.insert(activityTable).values({
    type: "room",
    message: `${student.name} transferred to Room ${newRoom.number}`,
  });

  const result = await getRoomWithOccupants(params.data.id);
  res.json(result);
});

export default router;

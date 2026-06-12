import { Router, type IRouter } from "express";
import { eq, and, sql } from "drizzle-orm";
import { db, studentsTable, roomsTable, feesTable, complaintsTable, visitorsTable, attendanceTable, activityTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];

  const [
    allStudents,
    activeStudents,
    allRooms,
    allFees,
    openComplaints,
    todayVisitors,
    todayPresent,
  ] = await Promise.all([
    db.select({ id: studentsTable.id }).from(studentsTable),
    db.select({ id: studentsTable.id }).from(studentsTable).where(eq(studentsTable.status, "active")),
    db.select({ id: roomsTable.id, status: roomsTable.status }).from(roomsTable),
    db.select({ amount: feesTable.amount, paidAmount: feesTable.paidAmount, status: feesTable.status }).from(feesTable),
    db.select({ id: complaintsTable.id }).from(complaintsTable).where(eq(complaintsTable.status, "open")),
    db.select({ id: visitorsTable.id }).from(visitorsTable).where(eq(visitorsTable.visitDate, today)),
    db.select({ id: attendanceTable.id }).from(attendanceTable).where(
      and(eq(attendanceTable.date, today), eq(attendanceTable.status, "present"))
    ),
  ]);

  const availableRooms = allRooms.filter((r) => r.status === "available").length;
  const occupiedRooms = allRooms.filter((r) => r.status === "occupied").length;

  const totalFeesCollected = allFees
    .filter((f) => f.status === "paid")
    .reduce((sum, f) => sum + Number(f.paidAmount), 0);

  const pendingFees = allFees
    .filter((f) => f.status !== "paid")
    .reduce((sum, f) => sum + Number(f.amount), 0);

  res.json({
    totalStudents: allStudents.length,
    activeStudents: activeStudents.length,
    totalRooms: allRooms.length,
    availableRooms,
    occupiedRooms,
    totalFeesCollected,
    pendingFees,
    openComplaints: openComplaints.length,
    todayVisitors: todayVisitors.length,
    todayPresent: todayPresent.length,
  });
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const activities = await db
    .select()
    .from(activityTable)
    .orderBy(sql`${activityTable.timestamp} DESC`)
    .limit(20);

  res.json(activities);
});

router.get("/dashboard/fee-summary", async (req, res): Promise<void> => {
  const fees = await db.select({
    month: feesTable.month,
    amount: feesTable.amount,
    paidAmount: feesTable.paidAmount,
    status: feesTable.status,
  }).from(feesTable);

  const byMonth: Record<string, { collected: number; pending: number; total: number }> = {};
  for (const fee of fees) {
    const m = fee.month;
    if (!byMonth[m]) byMonth[m] = { collected: 0, pending: 0, total: 0 };
    byMonth[m].total += Number(fee.amount);
    if (fee.status === "paid") {
      byMonth[m].collected += Number(fee.paidAmount);
    } else {
      byMonth[m].pending += Number(fee.amount);
    }
  }

  const result = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({ month, ...data }));

  res.json(result);
});

router.get("/dashboard/room-occupancy", async (req, res): Promise<void> => {
  const rooms = await db.select({
    id: roomsTable.id,
    type: roomsTable.type,
    status: roomsTable.status,
    capacity: roomsTable.capacity,
    occupancy: roomsTable.occupancy,
  }).from(roomsTable);

  const total = rooms.length;
  const available = rooms.filter((r) => r.status === "available").length;
  const occupied = rooms.filter((r) => r.status === "occupied").length;
  const maintenance = rooms.filter((r) => r.status === "maintenance").length;

  const typeMap: Record<string, { total: number; occupied: number }> = {};
  for (const room of rooms) {
    if (!typeMap[room.type]) typeMap[room.type] = { total: 0, occupied: 0 };
    typeMap[room.type].total++;
    if (room.status === "occupied") typeMap[room.type].occupied++;
  }

  const byType = Object.entries(typeMap).map(([type, data]) => ({ type, ...data }));

  res.json({ total, available, occupied, maintenance, byType });
});

router.get("/dashboard/complaint-stats", async (req, res): Promise<void> => {
  const complaints = await db.select({
    category: complaintsTable.category,
    status: complaintsTable.status,
  }).from(complaintsTable);

  const statMap: Record<string, { open: number; in_progress: number; resolved: number; total: number }> = {};
  for (const c of complaints) {
    if (!statMap[c.category]) statMap[c.category] = { open: 0, in_progress: 0, resolved: 0, total: 0 };
    statMap[c.category].total++;
    if (c.status === "open") statMap[c.category].open++;
    else if (c.status === "in_progress") statMap[c.category].in_progress++;
    else if (c.status === "resolved" || c.status === "closed") statMap[c.category].resolved++;
  }

  const result = Object.entries(statMap).map(([category, data]) => ({ category, ...data }));
  res.json(result);
});

export default router;

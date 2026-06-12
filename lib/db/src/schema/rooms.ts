import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const roomsTable = pgTable("rooms", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(),
  floor: integer("floor").notNull(),
  type: text("type").notNull(),
  capacity: integer("capacity").notNull(),
  occupancy: integer("occupancy").notNull().default(0),
  status: text("status").notNull().default("available"),
  monthlyRent: numeric("monthly_rent", { precision: 10, scale: 2 }).notNull().default("0"),
  amenities: text("amenities"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertRoomSchema = createInsertSchema(roomsTable).omit({ id: true, createdAt: true, occupancy: true });
export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof roomsTable.$inferSelect;

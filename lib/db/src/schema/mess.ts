import { pgTable, text, serial, timestamp, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messTable = pgTable("mess", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull(),
  month: text("month").notNull(),
  monthlyCharge: numeric("monthly_charge", { precision: 10, scale: 2 }).notNull(),
  mealsConsumed: integer("meals_consumed").notNull().default(0),
  specialRequests: text("special_requests"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMessSchema = createInsertSchema(messTable).omit({ id: true, createdAt: true });
export type InsertMess = z.infer<typeof insertMessSchema>;
export type MessRecord = typeof messTable.$inferSelect;

import { sqliteTable, integer, text, real } from "drizzle-orm/sqlite-core";
import { relations } from "drizzle-orm";

export const nannies = sqliteTable("nannies", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  shareId: text("share_id").unique().notNull(),
  name: text("name").notNull(),
  hourlyRateSingleChild: real("hourly_rate_single_child").notNull(),
  hourlyRateTwoChildren: real("hourly_rate_two_children").notNull(),
  defaultWeeklyHours: integer("default_weekly_hours").default(40),
  startDate: text("start_date"),
  allowedPTODays: integer("allowed_pto_days").default(10),
  allowedSickDays: integer("allowed_sick_days").default(5),
  createdAt: text("created_at").notNull(),
});

export const timeEntries = sqliteTable("time_entries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nannyId: integer("nanny_id").notNull().references(() => nannies.id),
  date: text("date").notNull(),
  hoursWorked: real("hours_worked").notNull(),
  childCount: integer("child_count").notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export const timeOff = sqliteTable("time_off", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  nannyId: integer("nanny_id").notNull().references(() => nannies.id),
  date: text("date").notNull(),
  type: text("type", { enum: ["PTO", "SICK", "UNPAID", "HOLIDAY"] }).notNull(),
  isPaid: integer("is_paid", { mode: "boolean" }).notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export const schoolSchedule = sqliteTable("school_schedule", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  type: text("type", { enum: ["NO_SCHOOL", "HALF_DAY"] }).notNull(),
  notes: text("notes"),
  createdAt: text("created_at").notNull(),
});

export const federalHolidays = sqliteTable("federal_holidays", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  date: text("date").notNull(),
  year: integer("year").notNull(),
  isPaid: integer("is_paid", { mode: "boolean" }).default(true),
});

export const nanniesRelations = relations(nannies, ({ many }) => ({
  timeEntries: many(timeEntries),
  timeOff: many(timeOff),
}));

export const timeEntriesRelations = relations(timeEntries, ({ one }) => ({
  nanny: one(nannies, {
    fields: [timeEntries.nannyId],
    references: [nannies.id],
  }),
}));

export const timeOffRelations = relations(timeOff, ({ one }) => ({
  nanny: one(nannies, {
    fields: [timeOff.nannyId],
    references: [nannies.id],
  }),
}));
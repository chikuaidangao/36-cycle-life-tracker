import { pgTable, serial, timestamp, unique, integer, text, check, boolean, date, varchar } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const yearlyGoals = pgTable("yearly_goals", {
	id: serial().primaryKey().notNull(),
	year: integer().notNull(),
	goalContent: text("goal_content").notNull(),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("yearly_goals_year_key").on(table.year),
]);

export const cycleGoals = pgTable("cycle_goals", {
	id: serial().primaryKey().notNull(),
	year: integer().notNull(),
	cycleNumber: integer("cycle_number").notNull(),
	goalContent: text("goal_content").notNull(),
	isCompleted: boolean("is_completed").default(false),
	completedAt: timestamp("completed_at", { mode: 'string' }),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("cycle_goals_year_cycle_number_key").on(table.year, table.cycleNumber),
	check("cycle_goals_cycle_number_check", sql`(cycle_number >= 1) AND (cycle_number <= 36)`),
]);

export const dailyRecords = pgTable("daily_records", {
	id: serial().primaryKey().notNull(),
	year: integer().notNull(),
	cycleNumber: integer("cycle_number").notNull(),
	recordDate: date("record_date").notNull(),
	content: text().notNull(),
	mood: varchar({ length: 20 }).default('neutral'),
	createdAt: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
	updatedAt: timestamp("updated_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
	unique("daily_records_record_date_key").on(table.recordDate),
	check("daily_records_cycle_number_check", sql`(cycle_number >= 1) AND (cycle_number <= 36)`),
	check("daily_records_mood_check", sql`(mood)::text = ANY ((ARRAY['happy'::character varying, 'calm'::character varying, 'sad'::character varying, 'anxious'::character varying, 'neutral'::character varying])::text[])`),
]);

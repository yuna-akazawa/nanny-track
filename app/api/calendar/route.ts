import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeEntries, timeOff, federalHolidays, schoolSchedule } from "@/lib/schema";
import { and, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    if (!month || !year) {
      return NextResponse.json(
        { error: "month and year parameters are required" },
        { status: 400 }
      );
    }

    const monthInt = parseInt(month);
    const yearInt = parseInt(year);

    // Calculate date range for the month
    const startDate = `${yearInt}-${monthInt.toString().padStart(2, '0')}-01`;
    const endDate = `${yearInt}-${monthInt.toString().padStart(2, '0')}-31`;

    // Fetch all data in parallel
    const [timeEntriesData, timeOffData, holidaysData, schoolScheduleData] = await Promise.all([
      // Time entries for the month
      db
        .select()
        .from(timeEntries)
        .where(
          and(
            gte(timeEntries.date, startDate),
            lte(timeEntries.date, endDate)
          )
        )
        .orderBy(timeEntries.date),

      // Time off for the month
      db
        .select()
        .from(timeOff)
        .where(
          and(
            gte(timeOff.date, startDate),
            lte(timeOff.date, endDate)
          )
        )
        .orderBy(timeOff.date),

      // Holidays for the year (since they might be relevant for adjacent months)
      db
        .select()
        .from(federalHolidays)
        .where(
          and(
            gte(federalHolidays.date, `${yearInt}-01-01`),
            lte(federalHolidays.date, `${yearInt}-12-31`)
          )
        )
        .orderBy(federalHolidays.date),

      // School schedule for the month
      db
        .select()
        .from(schoolSchedule)
        .where(
          and(
            gte(schoolSchedule.date, startDate),
            lte(schoolSchedule.date, endDate)
          )
        )
        .orderBy(schoolSchedule.date),
    ]);

    return NextResponse.json({
      month: monthInt,
      year: yearInt,
      timeEntries: timeEntriesData,
      timeOff: timeOffData,
      holidays: holidaysData,
      schoolSchedule: schoolScheduleData,
    });
  } catch (error) {
    console.error("Error fetching calendar data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { nannies, timeEntries, timeOff, federalHolidays, schoolSchedule } from "@/lib/schema";
import { and, gte, lte } from "drizzle-orm";
import { calculateYearSummary } from "@/lib/calculations";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const yearParam = searchParams.get("year");
    const currentYear = new Date().getFullYear();
    const year = yearParam ? parseInt(yearParam) : currentYear;

    // Validate year
    if (isNaN(year) || year < 2020 || year > currentYear + 1) {
      return NextResponse.json(
        { error: "Invalid year parameter" },
        { status: 400 }
      );
    }

    // Fetch all necessary data in parallel
    const [
      nannyData,
      timeEntriesData,
      timeOffData,
      holidaysData,
      schoolScheduleData
    ] = await Promise.all([
      // Get nanny data
      db.select().from(nannies).limit(1),

      // Get all time entries for the specified year
      db.select().from(timeEntries)
        .where(
          and(
            gte(timeEntries.date, `${year}-01-01`),
            lte(timeEntries.date, `${year}-12-31`)
          )
        ),

      // Get all time off entries for the specified year
      db.select().from(timeOff)
        .where(
          and(
            gte(timeOff.date, `${year}-01-01`),
            lte(timeOff.date, `${year}-12-31`)
          )
        ),

      // Get all holidays for the specified year
      db.select().from(federalHolidays)
        .where(
          and(
            gte(federalHolidays.date, `${year}-01-01`),
            lte(federalHolidays.date, `${year}-12-31`)
          )
        ),

      // Get all school schedule for the specified year
      db.select().from(schoolSchedule)
        .where(
          and(
            gte(schoolSchedule.date, `${year}-01-01`),
            lte(schoolSchedule.date, `${year}-12-31`)
          )
        )
    ]);

    if (!nannyData.length) {
      return NextResponse.json({ error: "No nanny data found" }, { status: 404 });
    }

    const nanny = nannyData[0];

    // Check if there's a specific start date for the nanny
    // For now, we'll assume nanny started at the beginning of time unless specified
    // This could be enhanced later to have a start date field in the nanny record
    const nannyStartDate = undefined; // Could be nanny.startDate if we add this field

    // Calculate year summary
    const summary = calculateYearSummary(
      timeEntriesData,
      timeOffData,
      holidaysData,
      schoolScheduleData,
      nanny,
      year,
      nannyStartDate
    );

    return NextResponse.json({
      ...summary,
      nannyName: nanny.name,
    });
  } catch (error) {
    console.error("Error fetching summary data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
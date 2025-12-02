import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { schoolSchedule } from "@/lib/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    const conditions = [];

    if (startDate && endDate) {
      conditions.push(
        and(
          gte(schoolSchedule.date, startDate),
          lte(schoolSchedule.date, endDate)
        )
      );
    } else if (month && year) {
      const yearInt = parseInt(year);
      const monthInt = parseInt(month);
      const startMonthDate = `${yearInt}-${monthInt.toString().padStart(2, '0')}-01`;
      const endMonthDate = `${yearInt}-${monthInt.toString().padStart(2, '0')}-31`;
      conditions.push(
        and(
          gte(schoolSchedule.date, startMonthDate),
          lte(schoolSchedule.date, endMonthDate)
        )
      );
    } else if (year) {
      const yearInt = parseInt(year);
      const startYearDate = `${yearInt}-01-01`;
      const endYearDate = `${yearInt}-12-31`;
      conditions.push(
        and(
          gte(schoolSchedule.date, startYearDate),
          lte(schoolSchedule.date, endYearDate)
        )
      );
    }

    let entries;

    if (conditions.length > 0) {
      entries = await db
        .select()
        .from(schoolSchedule)
        .where(and(...conditions))
        .orderBy(schoolSchedule.date);
    } else {
      entries = await db
        .select()
        .from(schoolSchedule)
        .orderBy(schoolSchedule.date);
    }

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Error fetching school schedule entries:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    // Check if there's already a school schedule entry for this date
    const existingEntry = await db
      .select()
      .from(schoolSchedule)
      .where(eq(schoolSchedule.date, data.date))
      .limit(1);

    if (existingEntry.length > 0) {
      return NextResponse.json(
        { error: "School schedule already exists for this date" },
        { status: 400 }
      );
    }

    const entry = await db
      .insert(schoolSchedule)
      .values({
        date: data.date,
        type: data.type,
        notes: data.notes || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(entry[0]);
  } catch (error) {
    console.error("Error creating school schedule entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
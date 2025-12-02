import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeEntries, nannies } from "@/lib/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    let entries;

    if (startDate && endDate) {
      entries = await db
        .select()
        .from(timeEntries)
        .where(
          and(
            gte(timeEntries.date, startDate),
            lte(timeEntries.date, endDate)
          )
        )
        .orderBy(timeEntries.date);
    } else {
      entries = await db
        .select()
        .from(timeEntries)
        .orderBy(timeEntries.date);
    }

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Error fetching time entries:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    const nanny = await db.select().from(nannies).limit(1);
    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    const entry = await db
      .insert(timeEntries)
      .values({
        nannyId: nanny[0].id,
        date: data.date,
        hoursWorked: data.hoursWorked,
        childCount: data.childCount,
        notes: data.notes || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(entry[0]);
  } catch (error) {
    console.error("Error creating time entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
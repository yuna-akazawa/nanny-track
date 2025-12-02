import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeEntries, nannies } from "@/lib/schema";
import { and, eq, gte, lte } from "drizzle-orm";
import { startOfWeek, endOfWeek, parseISO } from "date-fns";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const weekStartStr = searchParams.get("weekStart");

    if (!weekStartStr) {
      return NextResponse.json({ error: "weekStart parameter is required" }, { status: 400 });
    }

    const weekStartDate = parseISO(weekStartStr);
    const weekStart = startOfWeek(weekStartDate, { weekStartsOn: 1 }); // Monday
    const weekEnd = endOfWeek(weekStartDate, { weekStartsOn: 1 }); // Sunday

    const startStr = weekStart.toISOString().split('T')[0];
    const endStr = weekEnd.toISOString().split('T')[0];

    const entries = await db
      .select()
      .from(timeEntries)
      .where(
        and(
          gte(timeEntries.date, startStr),
          lte(timeEntries.date, endStr)
        )
      )
      .orderBy(timeEntries.date);

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Error fetching week entries:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();
    const entries = data.entries as Array<{
      id?: number;
      date: string;
      hoursWorked: number;
      childCount: number;
      notes?: string;
    }>;

    if (!Array.isArray(entries)) {
      return NextResponse.json({ error: "entries must be an array" }, { status: 400 });
    }

    const nanny = await db.select().from(nannies).limit(1);
    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    const results = [];

    for (const entry of entries) {
      if (entry.id) {
        // Update existing entry
        const updated = await db
          .update(timeEntries)
          .set({
            date: entry.date,
            hoursWorked: entry.hoursWorked,
            childCount: entry.childCount,
            notes: entry.notes || null,
          })
          .where(eq(timeEntries.id, entry.id))
          .returning();

        if (updated.length > 0) {
          results.push(updated[0]);
        }
      } else {
        // Create new entry
        const created = await db
          .insert(timeEntries)
          .values({
            nannyId: nanny[0].id,
            date: entry.date,
            hoursWorked: entry.hoursWorked,
            childCount: entry.childCount,
            notes: entry.notes || null,
            createdAt: new Date().toISOString(),
          })
          .returning();

        results.push(created[0]);
      }
    }

    return NextResponse.json(results);
  } catch (error) {
    console.error("Error bulk updating entries:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeOff, nannies, timeEntries } from "@/lib/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year");
    const type = searchParams.get("type");

    const conditions = [];

    if (year) {
      const yearInt = parseInt(year);
      const startDate = `${yearInt}-01-01`;
      const endDate = `${yearInt}-12-31`;
      conditions.push(
        and(
          gte(timeOff.date, startDate),
          lte(timeOff.date, endDate)
        )
      );
    }

    if (type && ["PTO", "SICK", "UNPAID", "HOLIDAY"].includes(type)) {
      conditions.push(eq(timeOff.type, type as any));
    }

    let entries;

    if (conditions.length > 0) {
      entries = await db
        .select()
        .from(timeOff)
        .where(and(...conditions))
        .orderBy(timeOff.date);
    } else {
      entries = await db
        .select()
        .from(timeOff)
        .orderBy(timeOff.date);
    }

    return NextResponse.json(entries);
  } catch (error) {
    console.error("Error fetching time off entries:", error);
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

    // Check if there's already a time off entry for this date
    const existingTimeOff = await db
      .select()
      .from(timeOff)
      .where(eq(timeOff.date, data.date))
      .limit(1);

    if (existingTimeOff.length > 0) {
      return NextResponse.json(
        { error: "Time off already exists for this date" },
        { status: 400 }
      );
    }

    // Check if there are hours logged for this date
    const existingHours = await db
      .select()
      .from(timeEntries)
      .where(eq(timeEntries.date, data.date))
      .limit(1);

    if (existingHours.length > 0) {
      return NextResponse.json(
        {
          error: "Hours are already logged for this date. Please remove hours first.",
          hasHours: true
        },
        { status: 400 }
      );
    }

    // Determine if the time off is paid
    let isPaid = false;
    if (data.type === "PTO" || data.type === "SICK") {
      isPaid = true;
    } else if (data.type === "HOLIDAY") {
      isPaid = data.isPaid || false;
    }

    const entry = await db
      .insert(timeOff)
      .values({
        nannyId: nanny[0].id,
        date: data.date,
        type: data.type,
        isPaid,
        notes: data.notes || null,
        createdAt: new Date().toISOString(),
      })
      .returning();

    return NextResponse.json(entry[0]);
  } catch (error) {
    console.error("Error creating time off entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
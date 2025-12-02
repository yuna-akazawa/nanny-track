import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { federalHolidays } from "@/lib/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const holidays = await db.select().from(federalHolidays).orderBy(federalHolidays.date);
    return NextResponse.json(holidays);
  } catch (error) {
    console.error("Error fetching holidays:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();

    const holiday = await db
      .insert(federalHolidays)
      .values({
        name: data.name,
        date: data.date,
        year: data.year,
        isPaid: data.isPaid,
      })
      .returning();

    return NextResponse.json(holiday[0]);
  } catch (error) {
    console.error("Error creating holiday:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
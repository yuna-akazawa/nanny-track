import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { nannies } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export async function GET() {
  try {
    const nanny = await db.select().from(nannies).limit(1);

    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    return NextResponse.json(nanny[0]);
  } catch (error) {
    console.error("Error fetching nanny:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const data = await request.json();

    const nanny = await db.select().from(nannies).limit(1);
    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    const updated = await db
      .update(nannies)
      .set({
        name: data.name,
        startDate: data.startDate,
        hourlyRateSingleChild: data.hourlyRateSingleChild,
        hourlyRateTwoChildren: data.hourlyRateTwoChildren,
        defaultWeeklyHours: data.defaultWeeklyHours,
        allowedPTODays: data.allowedPTODays,
        allowedSickDays: data.allowedSickDays,
      })
      .where(eq(nannies.id, nanny[0].id))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("Error updating nanny:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
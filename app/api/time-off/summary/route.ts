import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeOff, nannies } from "@/lib/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = searchParams.get("year") || new Date().getFullYear().toString();
    const yearInt = parseInt(year);

    const startDate = `${yearInt}-01-01`;
    const endDate = `${yearInt}-12-31`;

    // Get nanny data for allowances
    const nanny = await db.select().from(nannies).limit(1);
    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    // Get all time off entries for the year
    const entries = await db
      .select()
      .from(timeOff)
      .where(
        and(
          gte(timeOff.date, startDate),
          lte(timeOff.date, endDate)
        )
      );

    // Calculate summaries
    const ptoUsed = entries.filter(entry => entry.type === "PTO").length;
    const sickUsed = entries.filter(entry => entry.type === "SICK").length;
    const unpaidDays = entries.filter(entry => entry.type === "UNPAID").length;

    const ptoRemaining = Math.max(0, (nanny[0].allowedPTODays || 0) - ptoUsed);
    const sickRemaining = Math.max(0, (nanny[0].allowedSickDays || 0) - sickUsed);

    return NextResponse.json({
      year: yearInt,
      ptoUsed,
      ptoRemaining,
      ptoTotal: nanny[0].allowedPTODays || 0,
      sickUsed,
      sickRemaining,
      sickTotal: nanny[0].allowedSickDays || 0,
      unpaidDays,
    });
  } catch (error) {
    console.error("Error fetching time off summary:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
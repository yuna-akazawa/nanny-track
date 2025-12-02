import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { federalHolidays } from "@/lib/schema";
import { eq } from "drizzle-orm";

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function PUT(request: Request, { params }: Props) {
  try {
    const { id } = await params;
    const data = await request.json();

    const updated = await db
      .update(federalHolidays)
      .set({ isPaid: data.isPaid })
      .where(eq(federalHolidays.id, parseInt(id)))
      .returning();

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("Error updating holiday:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
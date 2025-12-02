import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { schoolSchedule } from "@/lib/schema";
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
      .update(schoolSchedule)
      .set({
        date: data.date,
        type: data.type,
        notes: data.notes || null,
      })
      .where(eq(schoolSchedule.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "School schedule entry not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("Error updating school schedule entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Props) {
  try {
    const { id } = await params;

    const deleted = await db
      .delete(schoolSchedule)
      .where(eq(schoolSchedule.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "School schedule entry not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "School schedule entry deleted successfully" });
  } catch (error) {
    console.error("Error deleting school schedule entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
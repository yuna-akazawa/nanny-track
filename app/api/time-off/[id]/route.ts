import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { timeOff } from "@/lib/schema";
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

    // Determine if the time off is paid
    let isPaid = false;
    if (data.type === "PTO" || data.type === "SICK") {
      isPaid = true;
    } else if (data.type === "HOLIDAY") {
      isPaid = data.isPaid || false;
    }

    const updated = await db
      .update(timeOff)
      .set({
        date: data.date,
        type: data.type,
        isPaid,
        notes: data.notes || null,
      })
      .where(eq(timeOff.id, parseInt(id)))
      .returning();

    if (updated.length === 0) {
      return NextResponse.json({ error: "Time off entry not found" }, { status: 404 });
    }

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error("Error updating time off entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: Props) {
  try {
    const { id } = await params;

    const deleted = await db
      .delete(timeOff)
      .where(eq(timeOff.id, parseInt(id)))
      .returning();

    if (deleted.length === 0) {
      return NextResponse.json({ error: "Time off entry not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Time off entry deleted successfully" });
  } catch (error) {
    console.error("Error deleting time off entry:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
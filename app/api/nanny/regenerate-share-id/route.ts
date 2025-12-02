import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { nannies } from "@/lib/schema";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

export async function POST() {
  try {
    const nanny = await db.select().from(nannies).limit(1);

    if (nanny.length === 0) {
      return NextResponse.json({ error: "No nanny found" }, { status: 404 });
    }

    const newShareId = nanoid(21);

    const updated = await db
      .update(nannies)
      .set({ shareId: newShareId })
      .where(eq(nannies.id, nanny[0].id))
      .returning();

    return NextResponse.json({ shareId: updated[0].shareId });
  } catch (error) {
    console.error("Error regenerating share ID:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
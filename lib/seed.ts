import { nanoid } from "nanoid";
import { db } from "./db";
import { nannies, federalHolidays } from "./schema";

export async function seedDatabase() {
  try {
    const shareId = nanoid(21);

    await db.insert(nannies).values({
      shareId,
      name: "Default Nanny",
      hourlyRateSingleChild: 22.00,
      hourlyRateTwoChildren: 27.00,
      defaultWeeklyHours: 40,
      startDate: new Date().toISOString().split('T')[0],
      allowedPTODays: 10,
      allowedSickDays: 5,
      createdAt: new Date().toISOString(),
    });

    const holidays2025 = [
      { name: "New Year's Day", date: "2025-01-01", year: 2025, isPaid: true },
      { name: "Martin Luther King Jr. Day", date: "2025-01-20", year: 2025, isPaid: true },
      { name: "Presidents' Day", date: "2025-02-17", year: 2025, isPaid: true },
      { name: "Memorial Day", date: "2025-05-26", year: 2025, isPaid: true },
      { name: "Juneteenth", date: "2025-06-19", year: 2025, isPaid: true },
      { name: "Independence Day", date: "2025-07-04", year: 2025, isPaid: true },
      { name: "Labor Day", date: "2025-09-01", year: 2025, isPaid: true },
      { name: "Thanksgiving", date: "2025-11-27", year: 2025, isPaid: true },
      { name: "Day after Thanksgiving", date: "2025-11-28", year: 2025, isPaid: true },
      { name: "Christmas Eve", date: "2025-12-24", year: 2025, isPaid: true },
      { name: "Christmas Day", date: "2025-12-25", year: 2025, isPaid: true },
    ];

    await db.insert(federalHolidays).values(holidays2025);

    console.log("✅ Database seeded successfully!");
    console.log(`🔗 Nanny share ID: ${shareId}`);

  } catch (error) {
    console.error("❌ Error seeding database:", error);
    throw error;
  }
}

if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
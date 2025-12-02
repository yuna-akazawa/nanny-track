import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { nannies, timeEntries, timeOff, federalHolidays, schoolSchedule } from "@/lib/schema";
import { and, gte, lte } from "drizzle-orm";
import {
  calculateCurrentWeekPay,
  calculateTimeOffBalance,
  calculateYearToDate,
  calculateSuggestedBonus
} from "@/lib/calculations";
import { format, addDays, isAfter, isBefore } from "date-fns";

interface UpcomingItem {
  date: string;
  type: "holiday" | "timeoff" | "school";
  icon: string;
  description: string;
}

export async function GET() {
  try {
    const currentYear = new Date().getFullYear();
    const today = new Date();

    // Fetch all necessary data in parallel
    const [
      nannyData,
      timeEntriesData,
      timeOffData,
      holidaysData,
      schoolScheduleData
    ] = await Promise.all([
      // Get nanny data
      db.select().from(nannies).limit(1),

      // Get all time entries for the current year
      db.select().from(timeEntries)
        .where(
          and(
            gte(timeEntries.date, `${currentYear}-01-01`),
            lte(timeEntries.date, `${currentYear}-12-31`)
          )
        ),

      // Get all time off entries for the current year
      db.select().from(timeOff)
        .where(
          and(
            gte(timeOff.date, `${currentYear}-01-01`),
            lte(timeOff.date, `${currentYear}-12-31`)
          )
        ),

      // Get all holidays for the current year
      db.select().from(federalHolidays)
        .where(
          and(
            gte(federalHolidays.date, `${currentYear}-01-01`),
            lte(federalHolidays.date, `${currentYear}-12-31`)
          )
        ),

      // Get all school schedule for the current year
      db.select().from(schoolSchedule)
        .where(
          and(
            gte(schoolSchedule.date, `${currentYear}-01-01`),
            lte(schoolSchedule.date, `${currentYear}-12-31`)
          )
        )
    ]);

    if (!nannyData.length) {
      return NextResponse.json({ error: "No nanny data found" }, { status: 404 });
    }

    const nanny = nannyData[0];

    // Calculate current week's pay
    const currentWeekPay = calculateCurrentWeekPay(
      timeEntriesData,
      holidaysData,
      schoolScheduleData,
      nanny
    );

    // Calculate time off balance
    const timeOffBalance = calculateTimeOffBalance(
      timeOffData,
      nanny,
      currentYear
    );

    // Calculate year to date
    const yearToDate = calculateYearToDate(
      timeEntriesData,
      timeOffData,
      holidaysData,
      schoolScheduleData,
      nanny,
      currentYear
    );

    // Calculate suggested bonus
    const suggestedBonus = calculateSuggestedBonus(
      yearToDate.totalPay,
      10, // Default 10%
      nanny
    );

    // Get upcoming items (next 5 notable dates)
    const upcoming: UpcomingItem[] = [];

    // Add holidays
    holidaysData
      .filter(holiday => {
        const holidayDate = new Date(holiday.date);
        return isAfter(holidayDate, today);
      })
      .slice(0, 5)
      .forEach(holiday => {
        upcoming.push({
          date: holiday.date,
          type: "holiday",
          icon: "🎄",
          description: holiday.name
        });
      });

    // Add scheduled time off
    timeOffData
      .filter(timeOffEntry => {
        const timeOffDate = new Date(timeOffEntry.date);
        return isAfter(timeOffDate, today);
      })
      .slice(0, 5)
      .forEach(timeOffEntry => {
        const icons = {
          PTO: "✈️",
          SICK: "🤒",
          UNPAID: "○",
          HOLIDAY: "🎄"
        };

        upcoming.push({
          date: timeOffEntry.date,
          type: "timeoff",
          icon: icons[timeOffEntry.type],
          description: `${timeOffEntry.type}${timeOffEntry.isPaid ? " (Paid)" : " (Unpaid)"}`
        });
      });

    // Add school days off
    schoolScheduleData
      .filter(school => {
        const schoolDate = new Date(school.date);
        return isAfter(schoolDate, today);
      })
      .slice(0, 5)
      .forEach(school => {
        upcoming.push({
          date: school.date,
          type: "school",
          icon: school.type === "NO_SCHOOL" ? "🏫" : "◐",
          description: school.type === "NO_SCHOOL" ? "No School" : "Half Day"
        });
      });

    // Sort upcoming items by date and take top 5
    upcoming.sort((a, b) => a.date.localeCompare(b.date));
    const upcomingTop5 = upcoming.slice(0, 5);

    // Format the week date range for current week
    const weekStart = new Date(currentWeekPay.weekStartDate);
    const weekEnd = new Date(currentWeekPay.weekEndDate);
    const weekRange = `${format(weekStart, 'MMM d')}-${format(weekEnd, 'd')}`;

    return NextResponse.json({
      currentWeekPay: {
        total: currentWeekPay.totalPay,
        hours: currentWeekPay.totalHours,
        breakdown: currentWeekPay.summary,
        weekRange
      },
      timeOffBalance: {
        ptoUsed: timeOffBalance.ptoUsed,
        ptoRemaining: timeOffBalance.ptoRemaining,
        sickUsed: timeOffBalance.sickUsed,
        sickRemaining: timeOffBalance.sickRemaining
      },
      upcoming: upcomingTop5,
      yearToDate: {
        totalPay: yearToDate.totalPay,
        totalHours: yearToDate.totalHours
      },
      suggestedBonus: {
        amount: suggestedBonus.amount,
        percentage: suggestedBonus.percentage
      },
      nannyName: nanny.name
    });
  } catch (error) {
    console.error("Error fetching dashboard data:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
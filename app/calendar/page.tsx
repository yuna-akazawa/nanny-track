"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  addMonths,
  subMonths,
  isSameMonth,
} from "date-fns";
import CalendarDayCell from "@/components/CalendarDayCell";

interface TimeEntry {
  id: number;
  date: string;
  hoursWorked: number;
  childCount: number;
  notes?: string;
}

interface TimeOffEntry {
  id: number;
  date: string;
  type: "PTO" | "SICK" | "UNPAID" | "HOLIDAY";
  isPaid: boolean;
  notes?: string;
}

interface Holiday {
  id: number;
  name: string;
  date: string;
  isPaid: boolean;
}

interface SchoolSchedule {
  id: number;
  date: string;
  type: "NO_SCHOOL" | "HALF_DAY";
  notes?: string;
}

interface CalendarData {
  month: number;
  year: number;
  timeEntries: TimeEntry[];
  timeOff: TimeOffEntry[];
  holidays: Holiday[];
  schoolSchedule: SchoolSchedule[];
}

interface DayDetails {
  date: Date;
  timeEntry?: TimeEntry;
  timeOffEntry?: TimeOffEntry;
  holiday?: Holiday;
  schoolSchedule?: SchoolSchedule;
}

function CalendarContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [currentDate, setCurrentDate] = useState(() => {
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    if (month && year) {
      return new Date(parseInt(year), parseInt(month) - 1, 1);
    }
    return new Date();
  });

  const [calendarData, setCalendarData] = useState<CalendarData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<DayDetails | null>(null);

  useEffect(() => {
    fetchCalendarData();
  }, [currentDate]);

  useEffect(() => {
    // Update URL when current date changes
    const month = currentDate.getMonth() + 1;
    const year = currentDate.getFullYear();
    router.replace(`/calendar?month=${month}&year=${year}`, { scroll: false });
  }, [currentDate, router]);

  const fetchCalendarData = async () => {
    try {
      const month = currentDate.getMonth() + 1;
      const year = currentDate.getFullYear();

      const response = await fetch(`/api/calendar?month=${month}&year=${year}`);

      if (response.ok) {
        const data = await response.json();
        setCalendarData(data);
      }
    } catch (error) {
      console.error("Error fetching calendar data:", error);
    } finally {
      setLoading(false);
    }
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate(prev =>
      direction === "prev" ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const getDataForDate = (date: Date) => {
    if (!calendarData) return {};

    const dateStr = format(date, "yyyy-MM-dd");

    const timeEntry = calendarData.timeEntries.find(entry => entry.date === dateStr);
    const timeOffEntry = calendarData.timeOff.find(entry => entry.date === dateStr);
    const holiday = calendarData.holidays.find(entry => entry.date === dateStr);
    const schoolSchedule = calendarData.schoolSchedule.find(entry => entry.date === dateStr);

    return { timeEntry, timeOffEntry, holiday, schoolSchedule };
  };

  const handleDayClick = (date: Date) => {
    const { timeEntry, timeOffEntry, holiday, schoolSchedule } = getDataForDate(date);

    setSelectedDay({
      date,
      timeEntry,
      timeOffEntry,
      holiday,
      schoolSchedule,
    });
  };

  // Calculate calendar grid
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd,
  });

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  if (loading) {
    return <div className="p-6">Loading calendar...</div>;
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Calendar</h1>
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateMonth("prev")}
            className="p-2 hover:bg-gray-100 rounded"
          >
            ← Previous
          </button>
          <h2 className="text-xl font-semibold min-w-[200px] text-center">
            {format(currentDate, "MMMM yyyy")}
          </h2>
          <button
            onClick={() => navigateMonth("next")}
            className="p-2 hover:bg-gray-100 rounded"
          >
            Next →
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Calendar Grid */}
        <div className="col-span-12 lg:col-span-8">
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            {/* Week Day Headers */}
            <div className="grid grid-cols-7 bg-gray-50">
              {weekDays.map(day => (
                <div
                  key={day}
                  className="p-3 text-center text-sm font-medium text-gray-700 border-b border-gray-200"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7">
              {calendarDays.map(date => {
                const { timeEntry, timeOffEntry, holiday, schoolSchedule } = getDataForDate(date);
                const isCurrentMonth = isSameMonth(date, currentDate);

                return (
                  <CalendarDayCell
                    key={date.toISOString()}
                    date={date}
                    timeEntry={timeEntry}
                    timeOffEntry={timeOffEntry}
                    holiday={holiday}
                    schoolSchedule={schoolSchedule}
                    isCurrentMonth={isCurrentMonth}
                    onClick={() => handleDayClick(date)}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Legend and Day Details */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          {/* Legend */}
          <div className="bg-white p-6 border border-gray-200 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">Legend</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-green-600 font-bold">●</span>
                <span>Worked hours</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-blue-600">✈️</span>
                <span>PTO</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-orange-600">🤒</span>
                <span>Sick day</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-600">○</span>
                <span>Unpaid time off</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-red-600">🎄</span>
                <span>Holiday</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-purple-600">🏫</span>
                <span>No school</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-amber-600">◐</span>
                <span>Half day</span>
              </div>
            </div>
          </div>

          {/* Day Details */}
          {selectedDay && (
            <div className="bg-white p-6 border border-gray-200 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">
                {format(selectedDay.date, "EEEE, MMMM d, yyyy")}
              </h3>

              <div className="space-y-4">
                {selectedDay.timeEntry && (
                  <div>
                    <h4 className="font-medium text-green-600">Hours Worked</h4>
                    <p className="text-sm text-gray-600">
                      {selectedDay.timeEntry.hoursWorked} hours • {selectedDay.timeEntry.childCount} child(ren)
                    </p>
                    {selectedDay.timeEntry.notes && (
                      <p className="text-sm text-gray-500">{selectedDay.timeEntry.notes}</p>
                    )}
                  </div>
                )}

                {selectedDay.timeOffEntry && (
                  <div>
                    <h4 className="font-medium text-blue-600">Time Off</h4>
                    <p className="text-sm text-gray-600">
                      {selectedDay.timeOffEntry.type} {selectedDay.timeOffEntry.isPaid ? "(Paid)" : "(Unpaid)"}
                    </p>
                    {selectedDay.timeOffEntry.notes && (
                      <p className="text-sm text-gray-500">{selectedDay.timeOffEntry.notes}</p>
                    )}
                  </div>
                )}

                {selectedDay.holiday && (
                  <div>
                    <h4 className="font-medium text-red-600">Holiday</h4>
                    <p className="text-sm text-gray-600">
                      {selectedDay.holiday.name} {selectedDay.holiday.isPaid ? "(Paid)" : "(Unpaid)"}
                    </p>
                  </div>
                )}

                {selectedDay.schoolSchedule && (
                  <div>
                    <h4 className="font-medium text-purple-600">School Schedule</h4>
                    <p className="text-sm text-gray-600">
                      {selectedDay.schoolSchedule.type === "NO_SCHOOL" ? "No School" : "Half Day"}
                    </p>
                    {selectedDay.schoolSchedule.notes && (
                      <p className="text-sm text-gray-500">{selectedDay.schoolSchedule.notes}</p>
                    )}
                  </div>
                )}

                {!selectedDay.timeEntry && !selectedDay.timeOffEntry && !selectedDay.holiday && !selectedDay.schoolSchedule && (
                  <p className="text-gray-500 text-sm">No events on this day</p>
                )}

                {/* Quick Actions */}
                <div className="pt-4 border-t border-gray-200">
                  <h4 className="font-medium mb-2">Quick Actions</h4>
                  <div className="space-y-2">
                    <button
                      onClick={() => router.push(`/hours?date=${format(selectedDay.date, "yyyy-MM-dd")}`)}
                      className="w-full text-left px-3 py-2 text-sm bg-green-50 hover:bg-green-100 rounded"
                    >
                      Add/Edit Hours
                    </button>
                    <button
                      onClick={() => router.push(`/time-off?date=${format(selectedDay.date, "yyyy-MM-dd")}`)}
                      className="w-full text-left px-3 py-2 text-sm bg-blue-50 hover:bg-blue-100 rounded"
                    >
                      Add Time Off
                    </button>
                    <button
                      onClick={() => router.push(`/school-schedule?date=${format(selectedDay.date, "yyyy-MM-dd")}`)}
                      className="w-full text-left px-3 py-2 text-sm bg-purple-50 hover:bg-purple-100 rounded"
                    >
                      Add School Day
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading calendar...</div>}>
      <CalendarContent />
    </Suspense>
  );
}
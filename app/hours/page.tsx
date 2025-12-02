"use client";

import { useState, useEffect } from "react";
import { startOfWeek, endOfWeek, addWeeks, format, eachDayOfInterval, parseISO } from "date-fns";
import { calculateWeeklyPay, getDefaultDailyHours } from "@/lib/calculations";
import { TableSkeleton } from "@/components/SkeletonLoader";
import EmptyState from "@/components/EmptyState";

interface TimeEntry {
  id?: number;
  date: string;
  hoursWorked: number;
  childCount: number;
  notes?: string;
}

interface Nanny {
  id: number;
  name: string;
  hourlyRateSingleChild: number;
  hourlyRateTwoChildren: number;
  defaultWeeklyHours: number;
  allowedPTODays: number;
  allowedSickDays: number;
}

interface Holiday {
  id: number;
  name: string;
  date: string;
  isPaid: boolean;
}

interface TimeOffEntry {
  id: number;
  date: string;
  type: "PTO" | "SICK" | "UNPAID" | "HOLIDAY";
  isPaid: boolean;
  notes?: string;
}

interface SchoolScheduleEntry {
  id: number;
  date: string;
  type: "NO_SCHOOL" | "HALF_DAY";
  notes?: string;
}

interface WeeklyEntry {
  date: string;
  hours: number;
  childCount: number;
  notes: string;
  existingId?: number;
}

export default function HoursPage() {
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [nanny, setNanny] = useState<Nanny | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [timeOffEntries, setTimeOffEntries] = useState<TimeOffEntry[]>([]);
  const [schoolScheduleEntries, setSchoolScheduleEntries] = useState<SchoolScheduleEntry[]>([]);
  const [weekEntries, setWeekEntries] = useState<WeeklyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(currentWeek, { weekStartsOn: 1 }); // Sunday
  const weekDays = eachDayOfInterval({ start: weekStart, end: weekEnd }).slice(0, 5); // Mon-Fri

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (nanny) {
      fetchWeekEntries();
    }
  }, [currentWeek, nanny]);

  const fetchData = async () => {
    try {
      const [nannyRes, holidaysRes, timeOffRes, schoolRes] = await Promise.all([
        fetch("/api/nanny"),
        fetch("/api/holidays"),
        fetch("/api/time-off"),
        fetch("/api/school-schedule")
      ]);

      if (nannyRes.ok) {
        const nannyData = await nannyRes.json();
        setNanny(nannyData);
      }

      if (holidaysRes.ok) {
        const holidaysData = await holidaysRes.json();
        setHolidays(holidaysData);
      }

      if (timeOffRes.ok) {
        const timeOffData = await timeOffRes.json();
        setTimeOffEntries(timeOffData);
      }

      if (schoolRes.ok) {
        const schoolData = await schoolRes.json();
        setSchoolScheduleEntries(schoolData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setMessage("Error loading data");
    } finally {
      setLoading(false);
    }
  };

  const fetchWeekEntries = async () => {
    try {
      const weekStartStr = weekStart.toISOString().split('T')[0];
      const response = await fetch(`/api/time-entries/week?weekStart=${weekStartStr}`);

      if (response.ok) {
        const entries: TimeEntry[] = await response.json();

        // Initialize week entries with defaults
        const weekEntryMap = new Map<string, WeeklyEntry>();

        // Set defaults for each weekday
        weekDays.forEach(day => {
          const dateStr = day.toISOString().split('T')[0];
          const schoolEntry = schoolScheduleEntries.find(school => school.date === dateStr);
          const defaultChildCount = schoolEntry?.type === "NO_SCHOOL" ? 2 : 1;

          weekEntryMap.set(dateStr, {
            date: dateStr,
            hours: getDefaultDailyHours(nanny!),
            childCount: defaultChildCount,
            notes: "",
          });
        });

        // Override with existing entries
        entries.forEach(entry => {
          weekEntryMap.set(entry.date, {
            date: entry.date,
            hours: entry.hoursWorked,
            childCount: entry.childCount,
            notes: entry.notes || "",
            existingId: entry.id,
          });
        });

        setWeekEntries(Array.from(weekEntryMap.values()).sort((a, b) => a.date.localeCompare(b.date)));
      }
    } catch (error) {
      console.error("Error fetching week entries:", error);
    }
  };

  const handleEntryChange = (date: string, field: keyof WeeklyEntry, value: any) => {
    setWeekEntries(prev => prev.map(entry =>
      entry.date === date ? { ...entry, [field]: value } : entry
    ));
  };

  const handleSave = async () => {
    if (!nanny) return;

    setSaving(true);
    setMessage("");

    try {
      const entriesToSave = weekEntries
        .filter(entry => entry.hours > 0)
        .map(entry => ({
          id: entry.existingId,
          date: entry.date,
          hoursWorked: entry.hours,
          childCount: entry.childCount,
          notes: entry.notes,
        }));

      const response = await fetch("/api/time-entries/week", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries: entriesToSave }),
      });

      if (response.ok) {
        setMessage("Hours saved successfully!");
        setTimeout(() => setMessage(""), 3000);
        await fetchWeekEntries(); // Refresh to get IDs for new entries
      } else {
        setMessage("Error saving hours");
      }
    } catch (error) {
      console.error("Error saving:", error);
      setMessage("Error saving hours");
    } finally {
      setSaving(false);
    }
  };

  const getHolidayForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return holidays.find(holiday => holiday.date === dateStr);
  };

  const getTimeOffForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return timeOffEntries.find(timeOff => timeOff.date === dateStr);
  };

  const getSchoolScheduleForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return schoolScheduleEntries.find(school => school.date === dateStr);
  };

  const getTimeOffBadgeColor = (type: string) => {
    switch (type) {
      case "PTO":
        return "bg-blue-100 text-blue-800";
      case "SICK":
        return "bg-orange-100 text-orange-800";
      case "UNPAID":
        return "bg-gray-100 text-gray-800";
      case "HOLIDAY":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getSchoolBadgeColor = (type: string) => {
    switch (type) {
      case "NO_SCHOOL":
        return "bg-purple-100 text-purple-800";
      case "HALF_DAY":
        return "bg-amber-100 text-amber-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getWeekCalculation = () => {
    if (!nanny) return { totalHours: 0, totalPay: 0, breakdown: [] };

    const entries: TimeEntry[] = weekEntries
      .filter(entry => entry.hours > 0)
      .map(entry => ({
        date: entry.date,
        hoursWorked: entry.hours,
        childCount: entry.childCount,
        notes: entry.notes,
      }));

    const weekHolidays = holidays.filter(holiday => {
      return weekDays.some(day => day.toISOString().split('T')[0] === holiday.date);
    });

    const weekSchoolSchedule = schoolScheduleEntries.filter(school => {
      return weekDays.some(day => day.toISOString().split('T')[0] === school.date);
    });

    return calculateWeeklyPay(entries, nanny, weekHolidays, weekSchoolSchedule);
  };

  const calculation = getWeekCalculation();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Week Navigation Skeleton */}
        <div className="flex items-center justify-between">
          <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-64 h-8 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-32 h-10 bg-gray-200 rounded animate-pulse"></div>
        </div>

        {/* Table Skeleton */}
        <TableSkeleton rows={5} columns={5} />

        {/* Weekly Summary Skeleton */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <div className="w-48 h-6 bg-gray-200 rounded animate-pulse mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <div className="w-32 h-4 bg-gray-200 rounded animate-pulse"></div>
              <div className="w-40 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="flex justify-end">
              <div className="w-24 h-10 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!nanny) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <EmptyState
          icon="⚙️"
          title="Setup Required"
          description="No nanny data found. Please complete the initial setup in settings."
          actionText="Go to Settings"
          actionHref="/settings"
        />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Week Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setCurrentWeek(prev => addWeeks(prev, -1))}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          ← Previous Week
        </button>

        <h1 className="text-2xl font-bold">
          Week of {format(weekStart, 'MMM d')} - {format(weekEnd, 'MMM d, yyyy')}
        </h1>

        <button
          onClick={() => setCurrentWeek(prev => addWeeks(prev, 1))}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Next Week →
        </button>
      </div>

      {message && (
        <div className="p-3 bg-blue-100 border border-blue-300 rounded">
          {message}
        </div>
      )}

      {/* Daily Hours Entry */}
      <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Day</th>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Hours</th>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Children</th>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Notes</th>
              <th className="px-4 py-3 text-left font-medium text-gray-900">Daily Pay</th>
            </tr>
          </thead>
          <tbody>
            {weekDays.map((day, index) => {
              const dateStr = day.toISOString().split('T')[0];
              const entry = weekEntries.find(e => e.date === dateStr);
              const holiday = getHolidayForDate(day);
              const timeOff = getTimeOffForDate(day);
              const schoolSchedule = getSchoolScheduleForDate(day);
              const rate = entry?.childCount === 1
                ? nanny.hourlyRateSingleChild
                : nanny.hourlyRateTwoChildren;
              const dailyPay = (entry?.hours || 0) * rate;

              // Determine if inputs should be disabled
              const isDisabled = (holiday?.isPaid && !entry?.existingId) || !!timeOff;

              return (
                <tr key={dateStr} className={index % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                  <td className="px-4 py-3">
                    <div>
                      <div className="font-medium">
                        {format(day, 'EEEE, MMM d')}
                      </div>
                      {holiday && (
                        <div className="text-sm text-green-600 font-medium">
                          🎄 {holiday.name} {holiday.isPaid ? "(Paid)" : "(Unpaid)"}
                        </div>
                      )}
                      {timeOff && (
                        <div className="text-sm font-medium mt-1">
                          <span className={`px-2 py-1 rounded text-xs ${getTimeOffBadgeColor(timeOff.type)}`}>
                            {timeOff.type} {timeOff.isPaid ? "(Paid)" : "(Unpaid)"}
                          </span>
                        </div>
                      )}
                      {schoolSchedule && (
                        <div className="text-sm font-medium mt-1">
                          <span className={`px-2 py-1 rounded text-xs ${getSchoolBadgeColor(schoolSchedule.type)}`}>
                            🏫 {schoolSchedule.type === "NO_SCHOOL" ? "No school - 2 kids" : "Half day"}
                            {schoolSchedule.notes && ` (${schoolSchedule.notes})`}
                          </span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="24"
                      value={entry?.hours || 0}
                      onChange={(e) => handleEntryChange(dateStr, 'hours', parseFloat(e.target.value) || 0)}
                      className={`w-20 p-2 border border-gray-300 rounded ${isDisabled ? 'bg-gray-100' : ''}`}
                      disabled={isDisabled}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={entry?.childCount || 1}
                      onChange={(e) => handleEntryChange(dateStr, 'childCount', parseInt(e.target.value))}
                      className={`p-2 border border-gray-300 rounded ${isDisabled ? 'bg-gray-100' : ''}`}
                      disabled={isDisabled}
                    >
                      <option value={1}>1 Child</option>
                      <option value={2}>2 Children</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="text"
                      value={entry?.notes || ""}
                      onChange={(e) => handleEntryChange(dateStr, 'notes', e.target.value)}
                      placeholder={isDisabled ? "Time off scheduled" : "Optional notes..."}
                      className={`w-full p-2 border border-gray-300 rounded ${isDisabled ? 'bg-gray-100' : ''}`}
                      disabled={isDisabled}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium">
                    ${dailyPay.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Weekly Summary */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Weekly Summary</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-lg">
              <span className="text-gray-600">Total Hours:</span>
              <span className="font-bold ml-2">{calculation.totalHours.toFixed(1)}</span>
            </div>
            <div className="text-lg">
              <span className="text-gray-600">Estimated Pay:</span>
              <span className="font-bold ml-2 text-green-600">${calculation.totalPay.toFixed(2)}</span>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {saving && (
                <div className="animate-spin rounded-full border-2 border-white border-t-transparent w-4 h-4"></div>
              )}
              {saving ? "Saving..." : "Save Hours"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
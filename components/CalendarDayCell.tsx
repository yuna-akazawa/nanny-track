"use client";

import { format, isSameDay, isToday } from "date-fns";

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

interface CalendarDayCellProps {
  date: Date;
  timeEntry?: TimeEntry;
  timeOffEntry?: TimeOffEntry;
  holiday?: Holiday;
  schoolSchedule?: SchoolSchedule;
  isCurrentMonth: boolean;
  onClick: () => void;
}

export default function CalendarDayCell({
  date,
  timeEntry,
  timeOffEntry,
  holiday,
  schoolSchedule,
  isCurrentMonth,
  onClick,
}: CalendarDayCellProps) {
  const dayNumber = format(date, "d");
  const isToday_ = isToday(date);

  const getBackgroundColor = () => {
    if (!isCurrentMonth) return "bg-gray-50";
    if (isToday_) return "bg-blue-50 border-blue-300";
    if (schoolSchedule?.type === "NO_SCHOOL") return "bg-purple-50";
    if (schoolSchedule?.type === "HALF_DAY") return "bg-amber-50";
    return "bg-white hover:bg-gray-50";
  };

  const getTextColor = () => {
    if (!isCurrentMonth) return "text-gray-400";
    if (isToday_) return "text-blue-900";
    return "text-gray-900";
  };

  const getIndicators = () => {
    const indicators = [];

    // Time entry indicator
    if (timeEntry) {
      indicators.push(
        <span key="work" className="text-green-600 text-sm font-bold">●</span>
      );
    }

    // Time off indicators
    if (timeOffEntry) {
      switch (timeOffEntry.type) {
        case "PTO":
          indicators.push(
            <span key="pto" className="text-blue-600 text-sm">✈️</span>
          );
          break;
        case "SICK":
          indicators.push(
            <span key="sick" className="text-orange-600 text-sm">🤒</span>
          );
          break;
        case "UNPAID":
          indicators.push(
            <span key="unpaid" className="text-gray-600 text-sm">○</span>
          );
          break;
      }
    }

    // Holiday indicator
    if (holiday) {
      indicators.push(
        <span key="holiday" className="text-red-600 text-sm">🎄</span>
      );
    }

    // School schedule indicators
    if (schoolSchedule) {
      if (schoolSchedule.type === "NO_SCHOOL") {
        indicators.push(
          <span key="no-school" className="text-purple-600 text-sm">🏫</span>
        );
      } else if (schoolSchedule.type === "HALF_DAY") {
        indicators.push(
          <span key="half-day" className="text-amber-600 text-sm">◐</span>
        );
      }
    }

    return indicators;
  };

  return (
    <button
      onClick={onClick}
      className={`
        w-full min-h-[60px] p-2 border border-gray-200 cursor-pointer transition-colors
        flex flex-col items-start justify-start
        ${getBackgroundColor()}
        ${isToday_ ? "border-2" : ""}
      `}
    >
      <div className={`text-sm font-medium ${getTextColor()}`}>
        {dayNumber}
      </div>
      <div className="flex flex-wrap gap-1 mt-1">
        {getIndicators()}
      </div>

      {/* Small text for hours worked */}
      {timeEntry && (
        <div className="text-xs text-gray-600 mt-1">
          {timeEntry.hoursWorked}h
        </div>
      )}
    </button>
  );
}
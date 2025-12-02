interface TimeEntry {
  id?: number;
  date: string;
  hoursWorked: number;
  childCount: number;
  notes?: string;
}

interface Nanny {
  hourlyRateSingleChild: number;
  hourlyRateTwoChildren: number;
  defaultWeeklyHours: number;
  allowedPTODays: number;
  allowedSickDays: number;
}

interface Holiday {
  date: string;
  isPaid: boolean;
  name: string;
}

interface SchoolSchedule {
  date: string;
  type: "NO_SCHOOL" | "HALF_DAY";
  notes?: string;
}

interface DayBreakdown {
  date: string;
  hours: number;
  childCount: number;
  rate: number;
  dailyPay: number;
  isHoliday: boolean;
  holidayName?: string;
  isSchoolOff: boolean;
  schoolType?: string;
}

interface WeeklyPayCalculation {
  totalHours: number;
  totalPay: number;
  breakdown: DayBreakdown[];
}

export function calculateWeeklyPay(
  entries: TimeEntry[],
  nanny: Nanny,
  holidays: Holiday[],
  schoolSchedule: SchoolSchedule[] = []
): WeeklyPayCalculation {
  const breakdown: DayBreakdown[] = [];
  let totalHours = 0;
  let totalPay = 0;

  const entryMap = new Map(entries.map(entry => [entry.date, entry]));
  const holidayMap = new Map(holidays.map(holiday => [holiday.date, holiday]));
  const schoolMap = new Map(schoolSchedule.map(school => [school.date, school]));

  // Calculate for each day in entries, holidays, or school schedule
  const allDates = new Set([
    ...entries.map(entry => entry.date),
    ...holidays.map(holiday => holiday.date),
    ...schoolSchedule.map(school => school.date)
  ]);

  for (const date of allDates) {
    const entry = entryMap.get(date);
    const holiday = holidayMap.get(date);
    const school = schoolMap.get(date);

    if (holiday?.isPaid && !entry) {
      // Paid holiday with no work entry - use default daily hours
      const defaultDailyHours = nanny.defaultWeeklyHours / 5; // Assuming 5-day work week
      const rate = nanny.hourlyRateSingleChild; // Default to single child rate for holidays
      const dailyPay = defaultDailyHours * rate;

      breakdown.push({
        date,
        hours: defaultDailyHours,
        childCount: 1,
        rate,
        dailyPay,
        isHoliday: true,
        holidayName: holiday.name,
        isSchoolOff: !!school,
        schoolType: school?.type,
      });

      totalHours += defaultDailyHours;
      totalPay += dailyPay;
    } else if (entry) {
      // Regular work entry - consider school schedule for child count if not manually set
      let childCount = entry.childCount;
      let rate = childCount === 1
        ? nanny.hourlyRateSingleChild
        : nanny.hourlyRateTwoChildren;

      // For school days off, if the entry uses single child rate, suggest two-child rate
      if (school?.type === "NO_SCHOOL" && childCount === 1) {
        // For v1, we'll just flag it but use the entered value
        // Future enhancement: could show warning or auto-adjust
      }

      const dailyPay = entry.hoursWorked * rate;

      breakdown.push({
        date: entry.date,
        hours: entry.hoursWorked,
        childCount,
        rate,
        dailyPay,
        isHoliday: !!holiday,
        holidayName: holiday?.name,
        isSchoolOff: !!school,
        schoolType: school?.type,
      });

      totalHours += entry.hoursWorked;
      totalPay += dailyPay;
    }
  }

  return {
    totalHours,
    totalPay,
    breakdown: breakdown.sort((a, b) => a.date.localeCompare(b.date)),
  };
}

export function getDefaultDailyHours(nanny: Nanny): number {
  return nanny.defaultWeeklyHours / 5; // Assuming 5-day work week
}

interface TimeOffEntry {
  id: number;
  date: string;
  type: "PTO" | "SICK" | "UNPAID" | "HOLIDAY";
  isPaid: boolean;
  notes?: string;
}

interface TimeOffBalance {
  ptoUsed: number;
  ptoRemaining: number;
  sickUsed: number;
  sickRemaining: number;
  unpaidDays: number;
}

export function calculateTimeOffBalance(
  timeOffEntries: TimeOffEntry[],
  nanny: Nanny,
  year: number
): TimeOffBalance {
  // Filter entries for the specified year
  const yearEntries = timeOffEntries.filter(entry => {
    const entryYear = new Date(entry.date).getFullYear();
    return entryYear === year;
  });

  // Count different types of time off
  const ptoUsed = yearEntries.filter(entry => entry.type === "PTO").length;
  const sickUsed = yearEntries.filter(entry => entry.type === "SICK").length;
  const unpaidDays = yearEntries.filter(entry => entry.type === "UNPAID").length;

  // Calculate remaining days
  const ptoRemaining = Math.max(0, nanny.allowedPTODays - ptoUsed);
  const sickRemaining = Math.max(0, nanny.allowedSickDays - sickUsed);

  return {
    ptoUsed,
    ptoRemaining,
    sickUsed,
    sickRemaining,
    unpaidDays,
  };
}

interface YearToDateCalculation {
  totalPay: number;
  totalHours: number;
  breakdown: {
    regularPay: number;
    holidayPay: number;
    ptoPay: number;
    sickPay: number;
  };
}

export function calculateYearToDate(
  timeEntries: TimeEntry[],
  timeOffEntries: TimeOffEntry[],
  holidays: Holiday[],
  schoolSchedule: SchoolSchedule[],
  nanny: Nanny,
  year: number
): YearToDateCalculation {
  const currentYear = new Date().getFullYear();
  const currentDate = new Date();

  // Filter entries for the specified year up to today (or end of year if past year)
  const endDate = year === currentYear ? currentDate : new Date(year, 11, 31);
  const startDate = new Date(year, 0, 1);

  const yearTimeEntries = timeEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const yearTimeOff = timeOffEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const yearHolidays = holidays.filter(holiday => {
    const holidayDate = new Date(holiday.date);
    return holidayDate >= startDate && holidayDate <= endDate;
  });

  const yearSchoolSchedule = schoolSchedule.filter(school => {
    const schoolDate = new Date(school.date);
    return schoolDate >= startDate && schoolDate <= endDate;
  });

  // Calculate regular work pay
  const weeklyCalc = calculateWeeklyPay(yearTimeEntries, nanny, yearHolidays, yearSchoolSchedule);

  // Calculate PTO and sick pay
  const paidTimeOff = yearTimeOff.filter(entry => entry.isPaid);
  const ptoEntries = paidTimeOff.filter(entry => entry.type === "PTO");
  const sickEntries = paidTimeOff.filter(entry => entry.type === "SICK");

  const defaultDailyHours = getDefaultDailyHours(nanny);
  const ptoPay = ptoEntries.length * defaultDailyHours * nanny.hourlyRateSingleChild;
  const sickPay = sickEntries.length * defaultDailyHours * nanny.hourlyRateSingleChild;

  // Separate holiday pay from regular pay
  const holidayPay = weeklyCalc.breakdown
    .filter(day => day.isHoliday)
    .reduce((sum, day) => sum + day.dailyPay, 0);

  const regularPay = weeklyCalc.totalPay - holidayPay;

  const totalPay = regularPay + holidayPay + ptoPay + sickPay;
  const totalHours = weeklyCalc.totalHours + (ptoEntries.length + sickEntries.length) * defaultDailyHours;

  return {
    totalPay,
    totalHours,
    breakdown: {
      regularPay,
      holidayPay,
      ptoPay,
      sickPay,
    },
  };
}

interface BonusCalculation {
  amount: number;
  percentage: number;
  alternatives: {
    oneWeek: number;
    twoWeeks: number;
  };
}

export function calculateSuggestedBonus(
  yearToDatePay: number,
  percentage: number = 10,
  nanny: Nanny
): BonusCalculation {
  const amount = Math.round(yearToDatePay * (percentage / 100));

  // Alternative calculations
  const weeklyPay = nanny.defaultWeeklyHours * nanny.hourlyRateSingleChild;
  const oneWeek = Math.round(weeklyPay);
  const twoWeeks = Math.round(weeklyPay * 2);

  return {
    amount,
    percentage,
    alternatives: {
      oneWeek,
      twoWeeks,
    },
  };
}

interface CurrentWeekPayCalculation extends WeeklyPayCalculation {
  weekStartDate: string;
  weekEndDate: string;
  summary: string; // e.g., "32 hrs single • 8 hrs double"
}

export function calculateCurrentWeekPay(
  timeEntries: TimeEntry[],
  holidays: Holiday[],
  schoolSchedule: SchoolSchedule[],
  nanny: Nanny,
  weekStartDate?: Date
): CurrentWeekPayCalculation {
  // Use provided week start or calculate current week (Monday start)
  const now = weekStartDate || new Date();
  const startOfCurrentWeek = new Date(now);
  startOfCurrentWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7)); // Monday = 0
  startOfCurrentWeek.setHours(0, 0, 0, 0);

  const endOfCurrentWeek = new Date(startOfCurrentWeek);
  endOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + 6); // Sunday
  endOfCurrentWeek.setHours(23, 59, 59, 999);

  const weekStartStr = startOfCurrentWeek.toISOString().split('T')[0];
  const weekEndStr = endOfCurrentWeek.toISOString().split('T')[0];

  // Filter entries for current week
  const weekTimeEntries = timeEntries.filter(entry => {
    return entry.date >= weekStartStr && entry.date <= weekEndStr;
  });

  const weekHolidays = holidays.filter(holiday => {
    return holiday.date >= weekStartStr && holiday.date <= weekEndStr;
  });

  const weekSchoolSchedule = schoolSchedule.filter(school => {
    return school.date >= weekStartStr && school.date <= weekEndStr;
  });

  // Calculate weekly pay
  const weeklyCalc = calculateWeeklyPay(weekTimeEntries, nanny, weekHolidays, weekSchoolSchedule);

  // Generate summary string
  const singleChildHours = weeklyCalc.breakdown
    .filter(day => day.childCount === 1)
    .reduce((sum, day) => sum + day.hours, 0);

  const twoChildHours = weeklyCalc.breakdown
    .filter(day => day.childCount === 2)
    .reduce((sum, day) => sum + day.hours, 0);

  let summary = "";
  if (singleChildHours > 0 && twoChildHours > 0) {
    summary = `${singleChildHours} hrs single • ${twoChildHours} hrs double`;
  } else if (singleChildHours > 0) {
    summary = `${singleChildHours} hrs single child`;
  } else if (twoChildHours > 0) {
    summary = `${twoChildHours} hrs double`;
  } else {
    summary = "No hours logged this week";
  }

  return {
    ...weeklyCalc,
    weekStartDate: weekStartStr,
    weekEndDate: weekEndStr,
    summary,
  };
}

interface MonthlyBreakdown {
  month: string;
  monthNumber: number;
  pay: number;
  hours: number;
}

interface YearSummary {
  year: number;
  compensation: {
    regularPay: number;
    holidayPay: number;
    ptoPay: number;
    sickPay: number;
    totalGross: number;
  };
  bonusSuggestions: {
    tenPercent: number;
    oneWeek: number;
    twoWeeks: number;
  };
  timeOffSummary: {
    ptoUsed: number;
    ptoTotal: number;
    sickUsed: number;
    sickTotal: number;
    holidaysPaid: number;
  };
  monthlyBreakdown: MonthlyBreakdown[];
  isPartialYear: boolean;
  startDate?: string;
  endDate: string;
}

export function calculateYearSummary(
  timeEntries: TimeEntry[],
  timeOffEntries: TimeOffEntry[],
  holidays: Holiday[],
  schoolSchedule: SchoolSchedule[],
  nanny: Nanny,
  year: number,
  nannyStartDate?: string
): YearSummary {
  const currentYear = new Date().getFullYear();
  const currentDate = new Date();

  // Determine start and end dates
  let startDate: Date;
  let endDate: Date;
  let isPartialYear = false;
  let startDateStr: string;

  if (nannyStartDate && new Date(nannyStartDate).getFullYear() === year) {
    startDate = new Date(nannyStartDate);
    startDateStr = nannyStartDate;
    isPartialYear = true;
  } else {
    startDate = new Date(year, 0, 1);
    startDateStr = `${year}-01-01`;
  }

  if (year === currentYear) {
    endDate = currentDate;
    isPartialYear = true;
  } else {
    endDate = new Date(year, 11, 31);
  }

  const endDateStr = endDate.toISOString().split('T')[0];

  // Filter all entries for the year and date range
  const yearTimeEntries = timeEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const yearTimeOff = timeOffEntries.filter(entry => {
    const entryDate = new Date(entry.date);
    return entryDate >= startDate && entryDate <= endDate;
  });

  const yearHolidays = holidays.filter(holiday => {
    const holidayDate = new Date(holiday.date);
    return holidayDate >= startDate && holidayDate <= endDate;
  });

  const yearSchoolSchedule = schoolSchedule.filter(school => {
    const schoolDate = new Date(school.date);
    return schoolDate >= startDate && schoolDate <= endDate;
  });

  // Calculate regular work pay using existing function
  const yearWorkCalc = calculateWeeklyPay(yearTimeEntries, nanny, yearHolidays, yearSchoolSchedule);

  // Separate holiday pay from regular pay
  const holidayPay = yearWorkCalc.breakdown
    .filter(day => day.isHoliday)
    .reduce((sum, day) => sum + day.dailyPay, 0);

  const regularPay = yearWorkCalc.totalPay - holidayPay;

  // Calculate paid time off compensation
  const paidTimeOff = yearTimeOff.filter(entry => entry.isPaid);
  const ptoEntries = paidTimeOff.filter(entry => entry.type === "PTO");
  const sickEntries = paidTimeOff.filter(entry => entry.type === "SICK");

  const defaultDailyHours = getDefaultDailyHours(nanny);
  const ptoPay = ptoEntries.length * defaultDailyHours * nanny.hourlyRateSingleChild;
  const sickPay = sickEntries.length * defaultDailyHours * nanny.hourlyRateSingleChild;

  const totalGross = regularPay + holidayPay + ptoPay + sickPay;

  // Calculate bonus suggestions
  const weeklyPay = nanny.defaultWeeklyHours * nanny.hourlyRateSingleChild;
  const bonusSuggestions = {
    tenPercent: Math.round(totalGross * 0.1),
    oneWeek: Math.round(weeklyPay),
    twoWeeks: Math.round(weeklyPay * 2),
  };

  // Count paid holidays
  const paidHolidays = yearHolidays.filter(holiday => holiday.isPaid).length;

  // Calculate time off summary
  const timeOffSummary = {
    ptoUsed: ptoEntries.length,
    ptoTotal: nanny.allowedPTODays,
    sickUsed: sickEntries.length,
    sickTotal: nanny.allowedSickDays,
    holidaysPaid: paidHolidays,
  };

  // Calculate monthly breakdown
  const monthlyBreakdown: MonthlyBreakdown[] = [];

  for (let month = 0; month < 12; month++) {
    const monthStart = new Date(year, month, 1);
    const monthEnd = new Date(year, month + 1, 0); // Last day of month

    // Skip months outside our date range
    if (monthEnd < startDate || monthStart > endDate) {
      continue;
    }

    const monthTimeEntries = yearTimeEntries.filter(entry => {
      const entryMonth = new Date(entry.date).getMonth();
      return entryMonth === month;
    });

    const monthHolidays = yearHolidays.filter(holiday => {
      const holidayMonth = new Date(holiday.date).getMonth();
      return holidayMonth === month;
    });

    const monthSchoolSchedule = yearSchoolSchedule.filter(school => {
      const schoolMonth = new Date(school.date).getMonth();
      return schoolMonth === month;
    });

    const monthTimeOff = yearTimeOff.filter(entry => {
      const entryMonth = new Date(entry.date).getMonth();
      return entryMonth === month && entry.isPaid;
    });

    // Calculate month's work pay
    const monthWorkCalc = calculateWeeklyPay(monthTimeEntries, nanny, monthHolidays, monthSchoolSchedule);

    // Calculate month's PTO/sick pay
    const monthPtoPay = monthTimeOff
      .filter(entry => entry.type === "PTO")
      .length * defaultDailyHours * nanny.hourlyRateSingleChild;

    const monthSickPay = monthTimeOff
      .filter(entry => entry.type === "SICK")
      .length * defaultDailyHours * nanny.hourlyRateSingleChild;

    const monthTotalPay = monthWorkCalc.totalPay + monthPtoPay + monthSickPay;
    const monthTotalHours = monthWorkCalc.totalHours + (monthTimeOff.length * defaultDailyHours);

    if (monthTotalPay > 0 || monthTotalHours > 0) {
      monthlyBreakdown.push({
        month: monthStart.toLocaleDateString('en-US', { month: 'long' }),
        monthNumber: month + 1,
        pay: monthTotalPay,
        hours: monthTotalHours,
      });
    }
  }

  return {
    year,
    compensation: {
      regularPay,
      holidayPay,
      ptoPay,
      sickPay,
      totalGross,
    },
    bonusSuggestions,
    timeOffSummary,
    monthlyBreakdown,
    isPartialYear,
    startDate: isPartialYear ? startDateStr : undefined,
    endDate: endDateStr,
  };
}
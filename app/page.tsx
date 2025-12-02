"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { format } from "date-fns";

interface DashboardData {
  currentWeekPay: {
    total: number;
    hours: number;
    breakdown: string;
    weekRange: string;
  };
  timeOffBalance: {
    ptoUsed: number;
    ptoRemaining: number;
    sickUsed: number;
    sickRemaining: number;
  };
  upcoming: Array<{
    date: string;
    type: string;
    icon: string;
    description: string;
  }>;
  yearToDate: {
    totalPay: number;
    totalHours: number;
  };
  suggestedBonus: {
    amount: number;
    percentage: number;
  };
  nannyName: string;
}

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/dashboard");
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
        setLastUpdated(new Date());
      } else {
        console.error("Failed to fetch dashboard data");
      }
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getProgressBarWidth = (used: number, total: number) => {
    return Math.min((used / total) * 100, 100);
  };

  const getProgressBarColor = (used: number, total: number) => {
    const percentage = (used / total) * 100;
    if (percentage < 50) return "bg-green-500";
    if (percentage < 80) return "bg-yellow-500";
    return "bg-red-500";
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white p-6 border border-gray-200 rounded-lg">
                <div className="h-4 bg-gray-200 rounded w-24 mb-4"></div>
                <div className="h-8 bg-gray-200 rounded w-32 mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-40"></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="max-w-6xl mx-auto p-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Welcome to NannyTrack</h1>
          <p className="text-gray-600 mb-6">Unable to load dashboard data. Please check your settings.</p>
          <Link href="/settings" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
            Go to Settings
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          NannyTrack Dashboard
        </h1>
        <div className="text-sm text-gray-500">
          Last updated: {format(lastUpdated, "MMM d, h:mm a")}
        </div>
      </div>

      {/* Current Week Pay - Prominent Card */}
      <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-8 rounded-lg shadow-lg">
        <h2 className="text-lg font-medium mb-2">This Week's Pay</h2>
        <div className="text-4xl font-bold mb-2">${dashboardData.currentWeekPay.total.toFixed(2)}</div>
        <div className="text-blue-100 mb-4">{dashboardData.currentWeekPay.breakdown}</div>
        <div className="flex items-center justify-between">
          <div className="text-blue-100">Week of {dashboardData.currentWeekPay.weekRange}</div>
          <Link
            href="/hours"
            className="bg-blue-400 hover:bg-blue-300 text-blue-900 px-4 py-2 rounded font-medium transition-colors"
          >
            View Breakdown
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Off Remaining */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Time Off Remaining</h3>
            <Link href="/time-off" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              View Details →
            </Link>
          </div>

          <div className="space-y-4">
            {/* PTO */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-700">PTO</span>
                <span className="text-sm text-gray-600">
                  {dashboardData.timeOffBalance.ptoRemaining} of {dashboardData.timeOffBalance.ptoUsed + dashboardData.timeOffBalance.ptoRemaining} days
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressBarColor(
                    dashboardData.timeOffBalance.ptoUsed,
                    dashboardData.timeOffBalance.ptoUsed + dashboardData.timeOffBalance.ptoRemaining
                  )}`}
                  style={{
                    width: `${getProgressBarWidth(
                      dashboardData.timeOffBalance.ptoUsed,
                      dashboardData.timeOffBalance.ptoUsed + dashboardData.timeOffBalance.ptoRemaining
                    )}%`
                  }}
                ></div>
              </div>
            </div>

            {/* Sick Days */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium text-gray-700">Sick Days</span>
                <span className="text-sm text-gray-600">
                  {dashboardData.timeOffBalance.sickRemaining} of {dashboardData.timeOffBalance.sickUsed + dashboardData.timeOffBalance.sickRemaining} days
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressBarColor(
                    dashboardData.timeOffBalance.sickUsed,
                    dashboardData.timeOffBalance.sickUsed + dashboardData.timeOffBalance.sickRemaining
                  )}`}
                  style={{
                    width: `${getProgressBarWidth(
                      dashboardData.timeOffBalance.sickUsed,
                      dashboardData.timeOffBalance.sickUsed + dashboardData.timeOffBalance.sickRemaining
                    )}%`
                  }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Upcoming Events */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Upcoming</h3>
            <Link href="/calendar" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              View Calendar →
            </Link>
          </div>

          {dashboardData.upcoming.length > 0 ? (
            <div className="space-y-3">
              {dashboardData.upcoming.map((item, index) => {
                const date = new Date(item.date);
                return (
                  <div key={index} className="flex items-center gap-3">
                    <div className="text-lg">{item.icon}</div>
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{item.description}</div>
                      <div className="text-sm text-gray-600">{format(date, "EEEE, MMM d")}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-gray-500 text-center py-4">
              No upcoming events
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Year to Date Summary */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Year to Date</h3>
            <Link href="/summary" className="text-blue-600 hover:text-blue-800 text-sm font-medium">
              Full Report →
            </Link>
          </div>

          <div className="space-y-4">
            <div>
              <div className="text-2xl font-bold text-green-600">
                ${dashboardData.yearToDate.totalPay.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">Total pay so far</div>
            </div>

            <div>
              <div className="text-lg font-semibold text-gray-900">
                {dashboardData.yearToDate.totalHours.toFixed(1)} hours
              </div>
              <div className="text-sm text-gray-600">Total hours worked</div>
            </div>
          </div>
        </div>

        {/* Suggested Bonus */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Bonus</h3>

          <div className="space-y-3">
            <div>
              <div className="text-2xl font-bold text-purple-600">
                ${dashboardData.suggestedBonus.amount.toFixed(2)}
              </div>
              <div className="text-sm text-gray-600">
                {dashboardData.suggestedBonus.percentage}% of gross pay
              </div>
            </div>

            <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded">
              Calculated as {dashboardData.suggestedBonus.percentage}% of year-to-date earnings.
              Consider this for holiday or year-end appreciation.
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Link
            href="/hours"
            className="flex items-center justify-center px-4 py-3 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg font-medium transition-colors"
          >
            <span className="mr-2">⏰</span>
            Log Hours
          </Link>

          <Link
            href="/time-off"
            className="flex items-center justify-center px-4 py-3 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors"
          >
            <span className="mr-2">✈️</span>
            Time Off
          </Link>

          <Link
            href="/calendar"
            className="flex items-center justify-center px-4 py-3 bg-purple-50 hover:bg-purple-100 text-purple-700 rounded-lg font-medium transition-colors"
          >
            <span className="mr-2">📅</span>
            Calendar
          </Link>

          <Link
            href="/settings"
            className="flex items-center justify-center px-4 py-3 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg font-medium transition-colors"
          >
            <span className="mr-2">⚙️</span>
            Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
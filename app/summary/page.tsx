"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { format } from "date-fns";

interface YearSummaryData {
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
  monthlyBreakdown: Array<{
    month: string;
    monthNumber: number;
    pay: number;
    hours: number;
  }>;
  isPartialYear: boolean;
  startDate?: string;
  endDate: string;
  nannyName: string;
}

export default function SummaryPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [summaryData, setSummaryData] = useState<YearSummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [customBonusInput, setCustomBonusInput] = useState("");
  const [customBonusAmount, setCustomBonusAmount] = useState(0);

  const currentYear = new Date().getFullYear();
  const selectedYear = parseInt(searchParams.get("year") || currentYear.toString());

  useEffect(() => {
    fetchSummaryData(selectedYear);
  }, [selectedYear]);

  const fetchSummaryData = async (year: number) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/summary?year=${year}`);
      if (response.ok) {
        const data = await response.json();
        setSummaryData(data);
      } else {
        console.error("Failed to fetch summary data");
      }
    } catch (error) {
      console.error("Error fetching summary data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleYearChange = (newYear: number) => {
    const params = new URLSearchParams();
    params.set("year", newYear.toString());
    router.push(`/summary?${params.toString()}`);
  };

  const handleCustomBonusChange = (value: string) => {
    setCustomBonusInput(value);
    const numValue = parseFloat(value) || 0;
    setCustomBonusAmount(numValue);
  };

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleCopyToClipboard = () => {
    if (!summaryData) return;

    const summary = `
${summaryData.nannyName} - ${summaryData.year} Year-End Summary
${summaryData.isPartialYear ? `Period: ${summaryData.startDate} to ${summaryData.endDate}` : `Full Year: ${summaryData.year}`}

COMPENSATION BREAKDOWN:
Regular Pay: ${formatCurrency(summaryData.compensation.regularPay)}
Holiday Pay: ${formatCurrency(summaryData.compensation.holidayPay)}
PTO Pay: ${formatCurrency(summaryData.compensation.ptoPay)}
Sick Pay: ${formatCurrency(summaryData.compensation.sickPay)}
──────────────────────
Total Gross: ${formatCurrency(summaryData.compensation.totalGross)}

BONUS SUGGESTIONS:
10% of gross: ${formatCurrency(summaryData.bonusSuggestions.tenPercent)}
One week's pay: ${formatCurrency(summaryData.bonusSuggestions.oneWeek)}
Two weeks' pay: ${formatCurrency(summaryData.bonusSuggestions.twoWeeks)}

TIME OFF SUMMARY:
PTO: ${summaryData.timeOffSummary.ptoUsed} of ${summaryData.timeOffSummary.ptoTotal} days used
Sick Days: ${summaryData.timeOffSummary.sickUsed} of ${summaryData.timeOffSummary.sickTotal} days used
Paid Holidays: ${summaryData.timeOffSummary.holidaysPaid} days

Generated on: ${format(new Date(), "MMMM d, yyyy")}
    `.trim();

    navigator.clipboard.writeText(summary).then(() => {
      alert("Summary copied to clipboard!");
    });
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-48 mb-8"></div>
          <div className="space-y-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white p-6 border border-gray-200 rounded-lg">
                <div className="h-6 bg-gray-200 rounded w-32 mb-4"></div>
                <div className="space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summaryData) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Year-End Summary</h1>
          <p className="text-gray-600">Unable to load summary data for {selectedYear}.</p>
        </div>
      </div>
    );
  }

  const yearOptions = [];
  for (let year = 2020; year <= currentYear; year++) {
    yearOptions.push(year);
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header with Year Selector */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Year-End Summary</h1>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleYearChange(selectedYear - 1)}
              disabled={selectedYear <= 2020}
              className="p-2 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
              ←
            </button>

            <select
              value={selectedYear}
              onChange={(e) => handleYearChange(parseInt(e.target.value))}
              className="p-2 border border-gray-300 rounded"
            >
              {yearOptions.map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>

            <button
              onClick={() => handleYearChange(selectedYear + 1)}
              disabled={selectedYear >= currentYear}
              className="p-2 hover:bg-gray-100 rounded disabled:opacity-50 disabled:cursor-not-allowed"
            >
              →
            </button>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Print/PDF
            </button>
            <button
              onClick={handleCopyToClipboard}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Copy Summary
            </button>
          </div>
        </div>
      </div>

      {/* Summary Info */}
      {summaryData.isPartialYear && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-blue-800">
            {summaryData.year === currentYear
              ? `Year to date summary (through ${format(new Date(summaryData.endDate), "MMMM d, yyyy")})`
              : `Partial year summary: ${summaryData.startDate ? format(new Date(summaryData.startDate), "MMMM d") : "Jan 1"} - ${format(new Date(summaryData.endDate), "MMMM d, yyyy")}`
            }
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Total Compensation */}
        <div className="lg:col-span-2 bg-white p-6 border border-gray-200 rounded-lg">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Total Compensation</h2>

          <div className="space-y-3">
            <div className="flex justify-between py-2">
              <span className="text-gray-700">Regular Pay:</span>
              <span className="font-medium">{formatCurrency(summaryData.compensation.regularPay)}</span>
            </div>

            {summaryData.compensation.holidayPay > 0 && (
              <div className="flex justify-between py-2">
                <span className="text-gray-700">Holiday Pay:</span>
                <span className="font-medium">{formatCurrency(summaryData.compensation.holidayPay)}</span>
              </div>
            )}

            {summaryData.compensation.ptoPay > 0 && (
              <div className="flex justify-between py-2">
                <span className="text-gray-700">PTO Pay:</span>
                <span className="font-medium">{formatCurrency(summaryData.compensation.ptoPay)}</span>
              </div>
            )}

            {summaryData.compensation.sickPay > 0 && (
              <div className="flex justify-between py-2">
                <span className="text-gray-700">Sick Pay:</span>
                <span className="font-medium">{formatCurrency(summaryData.compensation.sickPay)}</span>
              </div>
            )}

            <hr className="border-gray-300" />

            <div className="flex justify-between py-2 text-lg font-bold">
              <span>Total Gross:</span>
              <span className="text-green-600">{formatCurrency(summaryData.compensation.totalGross)}</span>
            </div>
          </div>
        </div>

        {/* Suggested Year-End Bonus */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Suggested Year-End Bonus</h3>

          <div className="space-y-3 mb-4">
            <div className="flex justify-between">
              <span className="text-gray-700">10% of gross:</span>
              <span className="font-medium text-purple-600">{formatCurrency(summaryData.bonusSuggestions.tenPercent)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-700">One week's pay:</span>
              <span className="font-medium">{formatCurrency(summaryData.bonusSuggestions.oneWeek)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-700">Two weeks' pay:</span>
              <span className="font-medium">{formatCurrency(summaryData.bonusSuggestions.twoWeeks)}</span>
            </div>
          </div>

          <div className="border-t pt-4">
            <label className="block text-sm text-gray-600 mb-2">Custom amount:</label>
            <div className="flex items-center gap-2">
              <span className="text-gray-500">$</span>
              <input
                type="number"
                value={customBonusInput}
                onChange={(e) => handleCustomBonusChange(e.target.value)}
                placeholder="0.00"
                className="flex-1 p-2 border border-gray-300 rounded"
                step="0.01"
                min="0"
              />
            </div>
            {customBonusAmount > 0 && (
              <p className="text-sm text-gray-600 mt-2">
                Custom bonus: {formatCurrency(customBonusAmount)}
              </p>
            )}
          </div>

          <p className="text-xs text-gray-500 mt-4 italic">
            Bonuses are optional and at your discretion
          </p>
        </div>

        {/* Time Off Summary */}
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Time Off Summary</h3>

          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-700">PTO:</span>
                <span className="text-sm text-gray-600">
                  {summaryData.timeOffSummary.ptoUsed} of {summaryData.timeOffSummary.ptoTotal} days
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min((summaryData.timeOffSummary.ptoUsed / summaryData.timeOffSummary.ptoTotal) * 100, 100)}%`
                  }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-700">Sick Days:</span>
                <span className="text-sm text-gray-600">
                  {summaryData.timeOffSummary.sickUsed} of {summaryData.timeOffSummary.sickTotal} days
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-orange-500 h-2 rounded-full"
                  style={{
                    width: `${Math.min((summaryData.timeOffSummary.sickUsed / summaryData.timeOffSummary.sickTotal) * 100, 100)}%`
                  }}
                ></div>
              </div>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-700">Paid Holidays:</span>
              <span className="font-medium">{summaryData.timeOffSummary.holidaysPaid} days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Breakdown */}
      {summaryData.monthlyBreakdown.length > 0 && (
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Monthly Breakdown</h3>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 text-gray-600">Month</th>
                  <th className="text-right py-2 text-gray-600">Hours</th>
                  <th className="text-right py-2 text-gray-600">Pay</th>
                </tr>
              </thead>
              <tbody>
                {summaryData.monthlyBreakdown.map((month) => (
                  <tr key={month.monthNumber} className="border-b border-gray-100">
                    <td className="py-2 text-gray-900">{month.month}</td>
                    <td className="py-2 text-right text-gray-700">{month.hours.toFixed(1)}</td>
                    <td className="py-2 text-right font-medium">{formatCurrency(month.pay)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tax Note */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <p className="text-sm text-gray-600">
          <strong>Note:</strong> This summary is for reference only. Please consult a tax professional for tax-related questions.
        </p>
      </div>
    </div>
  );
}
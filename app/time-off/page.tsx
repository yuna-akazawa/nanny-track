"use client";

import { useState, useEffect } from "react";
import { format, getYear } from "date-fns";
import { CardSkeleton, TableSkeleton } from "@/components/SkeletonLoader";
import EmptyState from "@/components/EmptyState";
import ConfirmationModal from "@/components/ConfirmationModal";

interface TimeOffEntry {
  id: number;
  date: string;
  type: "PTO" | "SICK" | "UNPAID" | "HOLIDAY";
  isPaid: boolean;
  notes?: string;
}

interface Summary {
  year: number;
  ptoUsed: number;
  ptoRemaining: number;
  ptoTotal: number;
  sickUsed: number;
  sickRemaining: number;
  sickTotal: number;
  unpaidDays: number;
}

export default function TimeOffPage() {
  const [entries, setEntries] = useState<TimeOffEntry[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    isOpen: boolean;
    entryId?: number;
    entryDate?: string;
  }>({ isOpen: false });

  // Form state
  const [formData, setFormData] = useState({
    date: "",
    type: "PTO" as "PTO" | "SICK" | "UNPAID",
    notes: "",
  });

  useEffect(() => {
    fetchData();
  }, [currentYear]);

  const fetchData = async () => {
    try {
      const [entriesRes, summaryRes] = await Promise.all([
        fetch(`/api/time-off?year=${currentYear}`),
        fetch(`/api/time-off/summary?year=${currentYear}`)
      ]);

      if (entriesRes.ok) {
        const entriesData = await entriesRes.json();
        setEntries(entriesData);
      }

      if (summaryRes.ok) {
        const summaryData = await summaryRes.json();
        setSummary(summaryData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setMessage("Error loading data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.date || !formData.type) {
      setMessage("Please fill in all required fields");
      return;
    }

    // Validation: check remaining balances
    if (summary) {
      if (formData.type === "PTO" && summary.ptoRemaining <= 0) {
        setMessage("No PTO days remaining");
        return;
      }
      if (formData.type === "SICK" && summary.sickRemaining <= 0) {
        setMessage("No sick days remaining");
        return;
      }
    }

    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch("/api/time-off", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setMessage("Time off request submitted successfully!");
        setFormData({ date: "", type: "PTO", notes: "" });
        await fetchData(); // Refresh data
        setTimeout(() => setMessage(""), 3000);
      } else {
        const error = await response.json();
        setMessage(error.error || "Error submitting request");
      }
    } catch (error) {
      console.error("Error submitting:", error);
      setMessage("Error submitting request");
    } finally {
      setSubmitting(false);
    }
  };

  const openDeleteConfirmation = (id: number, date: string) => {
    setDeleteConfirmation({
      isOpen: true,
      entryId: id,
      entryDate: date,
    });
  };

  const closeDeleteConfirmation = () => {
    setDeleteConfirmation({ isOpen: false });
  };

  const handleDelete = async () => {
    if (!deleteConfirmation.entryId) return;

    try {
      const response = await fetch(`/api/time-off/${deleteConfirmation.entryId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setMessage("Time off entry deleted successfully");
        await fetchData(); // Refresh data
        setTimeout(() => setMessage(""), 3000);
      } else {
        setMessage("Error deleting entry");
      }
    } catch (error) {
      console.error("Error deleting:", error);
      setMessage("Error deleting entry");
    }
  };

  const getTypeBadgeColor = (type: string) => {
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

  const getProgressBarColor = (type: string) => {
    switch (type) {
      case "PTO":
        return "bg-blue-500";
      case "SICK":
        return "bg-orange-500";
      default:
        return "bg-gray-500";
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header Skeleton */}
        <div className="flex items-center justify-between">
          <div className="w-48 h-8 bg-gray-200 rounded animate-pulse"></div>
          <div className="w-32 h-8 bg-gray-200 rounded animate-pulse"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form Skeleton */}
          <CardSkeleton />

          {/* Summary Skeleton */}
          <CardSkeleton />
        </div>

        {/* Table Skeleton */}
        <TableSkeleton rows={5} columns={4} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Time Off Management</h1>
        <div className="flex items-center space-x-4">
          <select
            value={currentYear}
            onChange={(e) => setCurrentYear(parseInt(e.target.value))}
            className="p-2 border border-gray-300 rounded"
          >
            {[...Array(5)].map((_, i) => {
              const year = new Date().getFullYear() - 2 + i;
              return (
                <option key={year} value={year}>
                  {year}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      {message && (
        <div className="p-3 bg-blue-100 border border-blue-300 rounded">
          {message}
        </div>
      )}

      {/* Request Time Off Form */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Request Time Off</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Type</label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="PTO"
                    checked={formData.type === "PTO"}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="mr-2"
                  />
                  PTO {summary && `(${summary.ptoRemaining} remaining)`}
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="SICK"
                    checked={formData.type === "SICK"}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="mr-2"
                  />
                  Sick {summary && `(${summary.sickRemaining} remaining)`}
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="UNPAID"
                    checked={formData.type === "UNPAID"}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="mr-2"
                  />
                  Unpaid
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Notes (optional)</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Reason for time off..."
                className="w-full p-2 border border-gray-300 rounded"
                rows={3}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
          >
            {submitting ? "Submitting..." : "Submit Request"}
          </button>
        </form>
      </div>

      {/* Year Summary */}
      {summary && (
        <div className="bg-white p-6 border border-gray-200 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">{summary.year} Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="text-sm font-medium text-gray-600 mb-1">PTO Days</div>
              <div className="text-lg font-bold mb-2">
                {summary.ptoUsed} used / {summary.ptoRemaining} remaining
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressBarColor("PTO")}`}
                  style={{ width: `${(summary.ptoUsed / summary.ptoTotal) * 100}%` }}
                />
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-600 mb-1">Sick Days</div>
              <div className="text-lg font-bold mb-2">
                {summary.sickUsed} used / {summary.sickRemaining} remaining
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`h-2 rounded-full ${getProgressBarColor("SICK")}`}
                  style={{ width: `${(summary.sickUsed / summary.sickTotal) * 100}%` }}
                />
              </div>
            </div>
            <div>
              <div className="text-sm font-medium text-gray-600 mb-1">Unpaid Days</div>
              <div className="text-lg font-bold">
                {summary.unpaidDays} taken
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Time Off Entries List */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-semibold">{currentYear} Time Off Entries</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {entries.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon="✈️"
                title="No time off taken yet"
                description={`You haven't logged any time off for ${currentYear}. Use the form above to add PTO, sick days, or unpaid time off.`}
              />
            </div>
          ) : (
            entries.map((entry) => (
              <div key={entry.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="text-lg font-medium">
                    {format(new Date(entry.date), "MMM d, yyyy")}
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${getTypeBadgeColor(entry.type)}`}
                  >
                    {entry.type}
                  </span>
                  {entry.notes && (
                    <div className="text-gray-600 text-sm">
                      {entry.notes}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => openDeleteConfirmation(entry.id, format(new Date(entry.date), "MMM d, yyyy"))}
                  className="text-red-600 hover:text-red-800 text-sm"
                >
                  Delete
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={deleteConfirmation.isOpen}
        onClose={closeDeleteConfirmation}
        onConfirm={handleDelete}
        title="Delete Time Off Entry"
        message={`Are you sure you want to delete the time off entry for ${deleteConfirmation.entryDate}? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}
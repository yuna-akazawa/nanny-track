"use client";

import { useState, useEffect } from "react";
import { format, isBefore, isAfter } from "date-fns";
import { CardSkeleton, TableSkeleton } from "@/components/SkeletonLoader";
import EmptyState from "@/components/EmptyState";

interface SchoolScheduleEntry {
  id: number;
  date: string;
  type: "NO_SCHOOL" | "HALF_DAY";
  notes?: string;
  createdAt: string;
}

export default function SchoolSchedulePage() {
  const [entries, setEntries] = useState<SchoolScheduleEntry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<SchoolScheduleEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<"all" | "upcoming" | "past">("all");
  const [editingEntry, setEditingEntry] = useState<SchoolScheduleEntry | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    date: "",
    type: "NO_SCHOOL" as "NO_SCHOOL" | "HALF_DAY",
    notes: "",
  });

  useEffect(() => {
    fetchEntries();
  }, []);

  useEffect(() => {
    applyFilter();
  }, [entries, filter]);

  const fetchEntries = async () => {
    try {
      const response = await fetch("/api/school-schedule");
      if (response.ok) {
        const data = await response.json();
        setEntries(data);
      }
    } catch (error) {
      console.error("Error fetching school schedule:", error);
      setMessage("Error loading school schedule");
    } finally {
      setLoading(false);
    }
  };

  const applyFilter = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let filtered = entries;

    switch (filter) {
      case "upcoming":
        filtered = entries.filter(entry =>
          isAfter(new Date(entry.date), today) ||
          entry.date === today.toISOString().split('T')[0]
        );
        break;
      case "past":
        filtered = entries.filter(entry =>
          isBefore(new Date(entry.date), today)
        );
        break;
      default:
        filtered = entries;
    }

    setFilteredEntries(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.date || !formData.type) {
      setMessage("Please fill in all required fields");
      return;
    }

    setSubmitting(true);
    setMessage("");

    try {
      const url = editingEntry
        ? `/api/school-schedule/${editingEntry.id}`
        : "/api/school-schedule";

      const method = editingEntry ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setMessage(editingEntry ? "Entry updated successfully!" : "School day added successfully!");
        setFormData({ date: "", type: "NO_SCHOOL", notes: "" });
        setEditingEntry(null);
        await fetchEntries();
        setTimeout(() => setMessage(""), 3000);
      } else {
        const error = await response.json();
        setMessage(error.error || "Error saving entry");
      }
    } catch (error) {
      console.error("Error saving:", error);
      setMessage("Error saving entry");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (entry: SchoolScheduleEntry) => {
    setEditingEntry(entry);
    setFormData({
      date: entry.date,
      type: entry.type,
      notes: entry.notes || "",
    });
  };

  const handleCancelEdit = () => {
    setEditingEntry(null);
    setFormData({ date: "", type: "NO_SCHOOL", notes: "" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this school schedule entry?")) {
      return;
    }

    try {
      const response = await fetch(`/api/school-schedule/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        setMessage("Entry deleted successfully");
        await fetchEntries();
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
      case "NO_SCHOOL":
        return "bg-red-100 text-red-800";
      case "HALF_DAY":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const addCommonBreak = (type: "winter" | "spring") => {
    const today = new Date();
    const currentYear = today.getFullYear();

    if (type === "winter") {
      // Winter break typically starts around Dec 20
      const winterStart = new Date(currentYear, 11, 20); // December 20
      setFormData({
        date: winterStart.toISOString().split('T')[0],
        type: "NO_SCHOOL",
        notes: "Winter Break",
      });
    } else if (type === "spring") {
      // Spring break typically in March/April
      const springStart = new Date(currentYear, 2, 25); // March 25
      setFormData({
        date: springStart.toISOString().split('T')[0],
        type: "NO_SCHOOL",
        notes: "Spring Break",
      });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Header Skeleton */}
        <div className="w-48 h-8 bg-gray-200 rounded animate-pulse"></div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Form Skeleton */}
          <CardSkeleton />

          {/* Quick Add Skeleton */}
          <div className="bg-white p-6 border border-gray-200 rounded-lg animate-pulse">
            <div className="w-32 h-6 bg-gray-200 rounded mb-4"></div>
            <div className="space-y-3">
              <div className="h-10 bg-gray-200 rounded"></div>
              <div className="h-10 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>

        {/* Filter and Table Skeleton */}
        <div>
          <div className="flex gap-2 mb-4">
            <div className="w-16 h-8 bg-gray-200 rounded animate-pulse"></div>
            <div className="w-20 h-8 bg-gray-200 rounded animate-pulse"></div>
            <div className="w-16 h-8 bg-gray-200 rounded animate-pulse"></div>
          </div>
          <TableSkeleton rows={5} columns={4} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <h1 className="text-3xl font-bold">School Schedule Management</h1>

      {message && (
        <div className="p-3 bg-blue-100 border border-blue-300 rounded">
          {message}
        </div>
      )}

      {/* Quick Add Section */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-lg font-semibold mb-4">Quick Add Common Breaks</h2>
        <div className="flex gap-4">
          <button
            onClick={() => addCommonBreak("winter")}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Add Winter Break
          </button>
          <button
            onClick={() => addCommonBreak("spring")}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
          >
            Add Spring Break
          </button>
        </div>
      </div>

      {/* Add/Edit School Day Form */}
      <div className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">
          {editingEntry ? "Edit School Day" : "Add School Day Off"}
        </h2>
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
                    value="NO_SCHOOL"
                    checked={formData.type === "NO_SCHOOL"}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="mr-2"
                  />
                  No School (full day off)
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="HALF_DAY"
                    checked={formData.type === "HALF_DAY"}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="mr-2"
                  />
                  Half Day
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Notes (optional)</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="e.g., Winter break, Teacher workday..."
                className="w-full p-2 border border-gray-300 rounded"
                rows={3}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
            >
              {submitting ? "Saving..." : (editingEntry ? "Update Entry" : "Add Entry")}
            </button>
            {editingEntry && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="bg-gray-600 text-white px-6 py-2 rounded hover:bg-gray-700"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Filter and List */}
      <div className="bg-white border border-gray-200 rounded-lg">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-semibold">School Schedule Entries</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setFilter("all")}
                className={`px-3 py-1 rounded text-sm ${
                  filter === "all" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilter("upcoming")}
                className={`px-3 py-1 rounded text-sm ${
                  filter === "upcoming" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                Upcoming
              </button>
              <button
                onClick={() => setFilter("past")}
                className={`px-3 py-1 rounded text-sm ${
                  filter === "past" ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"
                }`}
              >
                Past
              </button>
            </div>
          </div>
        </div>
        <div className="divide-y divide-gray-200">
          {filteredEntries.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon="🏫"
                title={filter === "all" ? "No school schedule entries" : `No ${filter} school days`}
                description={
                  filter === "all"
                    ? "No school schedule entries added yet. Use the form above to add days when school is closed or half days."
                    : filter === "upcoming"
                    ? "No upcoming school schedule changes."
                    : "No past school schedule entries."
                }
              />
            </div>
          ) : (
            filteredEntries.map((entry) => (
              <div key={entry.id} className="p-4 flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="text-lg font-medium">
                    {format(new Date(entry.date), "EEEE, MMM d, yyyy")}
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${getTypeBadgeColor(entry.type)}`}
                  >
                    {entry.type === "NO_SCHOOL" ? "No School" : "Half Day"}
                  </span>
                  {entry.notes && (
                    <div className="text-gray-600 text-sm">
                      {entry.notes}
                    </div>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="text-blue-600 hover:text-blue-800 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="text-red-600 hover:text-red-800 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
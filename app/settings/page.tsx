"use client";

import { useState, useEffect } from "react";

interface Nanny {
  id: number;
  shareId: string;
  name: string;
  hourlyRateSingleChild: number;
  hourlyRateTwoChildren: number;
  defaultWeeklyHours: number;
  startDate: string;
  allowedPTODays: number;
  allowedSickDays: number;
}

interface Holiday {
  id: number;
  name: string;
  date: string;
  year: number;
  isPaid: boolean;
}

export default function SettingsPage() {
  const [nanny, setNanny] = useState<Nanny | null>(null);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [nannyRes, holidaysRes] = await Promise.all([
        fetch("/api/nanny"),
        fetch("/api/holidays")
      ]);

      if (nannyRes.ok) {
        const nannyData = await nannyRes.json();
        setNanny(nannyData);
      }

      if (holidaysRes.ok) {
        const holidaysData = await holidaysRes.json();
        setHolidays(holidaysData);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setMessage("Error loading settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nanny) return;

    setSaving(true);
    setMessage("");

    try {
      const response = await fetch("/api/nanny", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nanny),
      });

      if (response.ok) {
        setMessage("Settings saved successfully!");
        setTimeout(() => setMessage(""), 3000);
      } else {
        setMessage("Error saving settings");
      }
    } catch (error) {
      console.error("Error saving:", error);
      setMessage("Error saving settings");
    } finally {
      setSaving(false);
    }
  };

  const copyShareLink = () => {
    if (nanny?.shareId) {
      const url = `${window.location.origin}/view/${nanny.shareId}`;
      navigator.clipboard.writeText(url);
      setMessage("Link copied to clipboard!");
      setTimeout(() => setMessage(""), 3000);
    }
  };

  const regenerateShareId = async () => {
    if (!confirm("This will generate a new shareable link. The old link will stop working. Continue?")) {
      return;
    }

    try {
      const response = await fetch("/api/nanny/regenerate-share-id", {
        method: "POST",
      });

      if (response.ok) {
        const data = await response.json();
        setNanny(prev => prev ? { ...prev, shareId: data.shareId } : null);
        setMessage("New shareable link generated!");
        setTimeout(() => setMessage(""), 3000);
      }
    } catch (error) {
      console.error("Error regenerating share ID:", error);
      setMessage("Error generating new link");
    }
  };

  const toggleHolidayPaid = async (holiday: Holiday) => {
    try {
      const response = await fetch(`/api/holidays/${holiday.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isPaid: !holiday.isPaid }),
      });

      if (response.ok) {
        setHolidays(prev =>
          prev.map(h =>
            h.id === holiday.id ? { ...h, isPaid: !h.isPaid } : h
          )
        );
      }
    } catch (error) {
      console.error("Error updating holiday:", error);
    }
  };

  if (loading) {
    return <div className="p-6">Loading...</div>;
  }

  if (!nanny) {
    return <div className="p-6">No nanny data found</div>;
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <h1 className="text-3xl font-bold">Settings</h1>

      {message && (
        <div className="p-3 bg-blue-100 border border-blue-300 rounded">
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* Nanny Information */}
        <section className="bg-white p-6 border border-gray-200 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Nanny Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input
                type="text"
                value={nanny.name}
                onChange={(e) => setNanny({ ...nanny, name: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Start Date</label>
              <input
                type="date"
                value={nanny.startDate || ""}
                onChange={(e) => setNanny({ ...nanny, startDate: e.target.value })}
                className="w-full p-2 border border-gray-300 rounded"
              />
            </div>
          </div>
        </section>

        {/* Hourly Rates */}
        <section className="bg-white p-6 border border-gray-200 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Hourly Rates</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Single Child ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={nanny.hourlyRateSingleChild}
                onChange={(e) => setNanny({ ...nanny, hourlyRateSingleChild: parseFloat(e.target.value) || 0 })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Two Children ($)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={nanny.hourlyRateTwoChildren}
                onChange={(e) => setNanny({ ...nanny, hourlyRateTwoChildren: parseFloat(e.target.value) || 0 })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
          </div>
        </section>

        {/* Work Schedule */}
        <section className="bg-white p-6 border border-gray-200 rounded-lg">
          <h2 className="text-xl font-semibold mb-4">Work Schedule & Time Off</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Default Weekly Hours</label>
              <input
                type="number"
                min="0"
                max="168"
                value={nanny.defaultWeeklyHours}
                onChange={(e) => setNanny({ ...nanny, defaultWeeklyHours: parseInt(e.target.value) || 0 })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">PTO Days per Year</label>
              <input
                type="number"
                min="0"
                value={nanny.allowedPTODays}
                onChange={(e) => setNanny({ ...nanny, allowedPTODays: parseInt(e.target.value) || 0 })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Sick Days per Year</label>
              <input
                type="number"
                min="0"
                value={nanny.allowedSickDays}
                onChange={(e) => setNanny({ ...nanny, allowedSickDays: parseInt(e.target.value) || 0 })}
                className="w-full p-2 border border-gray-300 rounded"
                required
              />
            </div>
          </div>
        </section>

        <button
          type="submit"
          disabled={saving}
          className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-gray-400"
        >
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>

      {/* Shareable Link */}
      <section className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Shareable Nanny View</h2>
        <p className="text-gray-600 mb-4">
          Share this link with your nanny so they can view their schedule and time off.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={`${typeof window !== 'undefined' ? window.location.origin : ''}/view/${nanny.shareId}`}
            readOnly
            className="flex-1 p-2 border border-gray-300 rounded bg-gray-50"
          />
          <button
            type="button"
            onClick={copyShareLink}
            className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
          >
            Copy Link
          </button>
          <button
            type="button"
            onClick={regenerateShareId}
            className="bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700"
          >
            Regenerate
          </button>
        </div>
      </section>

      {/* Federal Holidays */}
      <section className="bg-white p-6 border border-gray-200 rounded-lg">
        <h2 className="text-xl font-semibold mb-4">Federal Holidays</h2>
        <div className="space-y-2">
          {holidays.map((holiday) => (
            <div key={holiday.id} className="flex items-center justify-between p-3 border border-gray-200 rounded">
              <div>
                <span className="font-medium">{holiday.name}</span>
                <span className="text-gray-600 ml-2">({holiday.date})</span>
              </div>
              <button
                type="button"
                onClick={() => toggleHolidayPaid(holiday)}
                className={`px-3 py-1 rounded text-sm ${
                  holiday.isPaid
                    ? "bg-green-100 text-green-800"
                    : "bg-gray-100 text-gray-800"
                }`}
              >
                {holiday.isPaid ? "Paid" : "Unpaid"}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
'use client';

import React, { useEffect, useState } from 'react';
import { Calendar as CalendarIcon, Clock, Sparkles, CheckSquare, Square, Loader2, AlertCircle } from 'lucide-react';

interface ScheduleItem {
  id: string;
  dayNumber: number;
  date: string;
  topic: string;
  allocatedHours: number;
  completed: boolean;
  notes?: string;
}

interface StudyPlan {
  id: string;
  examDate: string;
  dailyHours: number;
  items: ScheduleItem[];
}

export default function StudyPlannerPage() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [examDate, setExamDate] = useState('2026-09-15');
  const [dailyHours, setDailyHours] = useState(3.5);
  const [weakTopics, setWeakTopics] = useState('');

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/planner')
      .then((res) => res.json())
      .then((data) => {
        if (data.plan) {
          setPlan(data.plan);
          setExamDate(data.plan.examDate);
          setDailyHours(data.plan.dailyHours);
        }
      })
      .catch((err) => console.error('Failed to fetch plan:', err))
      .finally(() => setInitialLoading(false));
  }, []);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const weakTopicsArray = weakTopics
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/planner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examDate,
          dailyHours: Number(dailyHours),
          weakTopics: weakTopicsArray,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate study plan.');

      setPlan(data.plan);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleItemCompletion = async (itemId: string, currentCompleted: boolean) => {
    const nextCompleted = !currentCompleted;

    // Optimistic UI update
    if (plan) {
      setPlan({
        ...plan,
        items: plan.items.map((i) => (i.id === itemId ? { ...i, completed: nextCompleted } : i)),
      });
    }

    try {
      await fetch('/api/planner', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, completed: nextCompleted }),
      });
    } catch (err) {
      console.error('Failed to update task completion:', err);
    }
  };

  const totalItems = plan?.items.length || 0;
  const completedItems = plan?.items.filter((i) => i.completed).length || 0;
  const completionPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Title */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Adaptive AI Study Planner
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Input your target exam date and daily study availability to generate an optimized AI timetable.
            </p>
          </div>
        </div>
      </div>

      {/* Generator Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleGeneratePlan} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Exam Target Date
            </label>
            <input
              type="date"
              required
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Daily Available Hours: <span className="text-emerald-600 font-bold">{dailyHours} hrs/day</span>
            </label>
            <input
              type="range"
              min={1}
              max={10}
              step={0.5}
              value={dailyHours}
              onChange={(e) => setDailyHours(parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Weak Topics (Comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Recursion, Dynamic Programming"
              value={weakTopics}
              onChange={(e) => setWeakTopics(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="md:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Schedule...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate Adaptive Timetable</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Schedule Display */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 mb-6 gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Active Daily Study Timetable</h2>
            <p className="text-xs text-slate-500">
              Exam Date: {plan?.examDate || 'Not set'} • {plan?.dailyHours || 0} Hours/Day Target
            </p>
          </div>

          {plan && (
            <div className="flex items-center space-x-3">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Completion Progress: {completionPercentage}%
              </span>
              <div className="w-32 bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {initialLoading ? (
          <div className="py-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-xs">Loading study schedule...</p>
          </div>
        ) : !plan || plan.items.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <CalendarIcon className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Study Plan Created Yet</h3>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-sm mx-auto">
              Select your exam date and click "Generate Adaptive Timetable" to produce a customized study schedule.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {plan.items.map((item) => (
              <div
                key={item.id}
                onClick={() => toggleItemCompletion(item.id, item.completed)}
                className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                  item.completed
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60 text-slate-500 line-through'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-slate-900 dark:text-white'
                }`}
              >
                <div className="flex items-center space-x-3.5 min-w-0">
                  <button type="button" className="text-emerald-600 focus:outline-none flex-shrink-0">
                    {item.completed ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                        Day {item.dayNumber} ({item.date})
                      </span>
                    </div>
                    <h4 className="font-semibold text-sm mt-0.5 truncate">{item.topic}</h4>
                    {item.notes && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 no-underline">{item.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2 text-xs font-semibold text-slate-600 dark:text-slate-300 ml-4 whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{item.allocatedHours} hrs</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

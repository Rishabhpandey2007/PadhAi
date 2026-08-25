'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Calendar,
  MessageSquare,
  FileQuestion,
  BarChart3,
  Lightbulb,
  ArrowRight,
  TrendingUp,
  Target,
  CheckCircle2,
  Flame,
  Sparkles,
} from 'lucide-react';

export default function DashboardOverviewPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [recommendation, setRecommendation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        const [mRes, rRes] = await Promise.all([
          fetch('/api/metrics'),
          fetch('/api/recommender'),
        ]);

        const mData = await mRes.json();
        const rData = await rRes.json();

        setMetrics(mData);
        setRecommendation(rData.recommendation);
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-200 dark:border-slate-800 pb-6 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            Academic Performance Hub
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time syllabus analysis, study schedule tracking, and AI tutoring insights.
          </p>
        </div>

        <Link
          href="/dashboard/analyzer"
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm self-start md:self-auto"
        >
          <FileText className="w-4 h-4" />
          <span>Upload Syllabus / PYQ</span>
        </Link>
      </div>

      {/* "What Should I Study Now?" Recommender Hero Banner */}
      <div className="p-6 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/50 dark:bg-amber-950/20 relative overflow-hidden">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-amber-500 text-white rounded-xl shadow-sm">
            <Lightbulb className="w-6 h-6" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> AI Recommended Focus
              </span>
            </div>

            {loading ? (
              <div className="h-6 w-3/4 bg-amber-200/50 dark:bg-amber-900/40 rounded animate-pulse mt-2" />
            ) : (
              <>
                <h2 className="text-lg font-bold text-slate-900 dark:text-amber-100 mt-1">
                  {recommendation?.recommendedTopic || 'Upload Syllabus to Get Recommendations'}
                </h2>
                <p className="text-sm text-slate-600 dark:text-amber-200/80 mt-1">
                  {recommendation?.priorityReason ||
                    'Upload your syllabus and previous year questions to receive personalized AI recommendations.'}
                </p>

                {recommendation?.actionableSteps && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {recommendation.actionableSteps.map((step: string, idx: number) => (
                      <span
                        key={idx}
                        className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-white dark:bg-amber-900/60 text-slate-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800"
                      >
                        • {step}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <Link
            href="/dashboard/recommender"
            className="hidden sm:inline-flex items-center text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline gap-1 whitespace-nowrap self-center"
          >
            <span>View Full Reason</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Real Performance Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Overall Test Average
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics ? `${metrics.overallAvgScore}%` : '0%'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {metrics?.totalAttempts || 0} Attempts
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-3">
            <div
              className="bg-brand-600 h-1.5 rounded-full transition-all"
              style={{ width: `${metrics?.overallAvgScore || 0}%` }}
            />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Study Schedule Progress
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics ? `${metrics.planCompletionRate}%` : '0%'}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {metrics?.completedTasksCount || 0} / {metrics?.totalTasksCount || 0} Tasks
            </span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 mt-3">
            <div
              className="bg-emerald-500 h-1.5 rounded-full transition-all"
              style={{ width: `${metrics?.planCompletionRate || 0}%` }}
            />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              High-Priority Topics
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-lg">
              <Target className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics?.topicBreakdown?.highPriorityCount || 0}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Out of {metrics?.topicBreakdown?.topicsCount || 0} Identified
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
            PYQ High Frequency Topics
          </p>
        </div>

        {/* Metric 4 */}
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Active Learning Streak
            </span>
            <div className="p-2 bg-orange-50 dark:bg-orange-950 text-orange-600 rounded-lg">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-2xl font-bold text-slate-900 dark:text-white">
              {metrics?.activeStreakDays || 0} Days
            </span>
            <span className="text-xs text-orange-600 dark:text-orange-400 font-medium">
              Active Streak
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
            Keep completing study plan items daily
          </p>
        </div>
      </div>

      {/* 6 Core Modules Quick Action Navigation Cards */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          Platform Modules
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Module 1 */}
          <Link
            href="/dashboard/analyzer"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg group-hover:bg-brand-600 group-hover:text-white transition-colors">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Syllabus & PYQ Analyzer</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 1</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Upload course PDFs to generate high-frequency topic heatmaps and question priorities.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-brand-600 dark:text-brand-400 group-hover:translate-x-1 transition-transform">
              <span>Open Analyzer</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>

          {/* Module 2 */}
          <Link
            href="/dashboard/planner"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Adaptive AI Study Planner</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 2</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Generate personalized daily timetables tailored to exam date and weak subjects.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
              <span>View Timetable</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>

          {/* Module 3 */}
          <Link
            href="/dashboard/teacher"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-lg group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Friendly AI Teacher</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 3 • Text + Voice</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Ask doubts via chat or voice (Speech-to-Text / Text-to-Speech) for instant clear explanations.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-purple-600 dark:text-purple-400 group-hover:translate-x-1 transition-transform">
              <span>Start Chat</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>

          {/* Module 4 */}
          <Link
            href="/dashboard/assessment"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-colors">
                <FileQuestion className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">AI Assessment Generator</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 4</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Generate MCQs, Short, and Long questions with instant answer keys and PDF export.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
              <span>Generate Test</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>

          {/* Module 5 */}
          <Link
            href="/dashboard/metrics"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950 text-rose-600 rounded-lg group-hover:bg-rose-600 group-hover:text-white transition-colors">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Performance Analytics</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 5</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              View real score trends, strong vs. weak topic breakdown, and study completion charts.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-rose-600 dark:text-rose-400 group-hover:translate-x-1 transition-transform">
              <span>View Analytics</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>

          {/* Module 6 */}
          <Link
            href="/dashboard/recommender"
            className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-brand-500 dark:hover:border-brand-500 transition-all shadow-sm group"
          >
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <Lightbulb className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">What Should I Study Now?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">Module 6</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-3 leading-relaxed">
              Get data-backed immediate topic recommendations based on PYQs and recent test gaps.
            </p>
            <div className="mt-4 flex items-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">
              <span>View Advice</span>
              <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

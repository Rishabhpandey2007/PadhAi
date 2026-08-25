'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lightbulb, Sparkles, ArrowRight, CheckCircle2, MessageSquare, FileQuestion, Loader2 } from 'lucide-react';

export default function RecommenderModulePage() {
  const [recommendation, setRecommendation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/recommender')
      .then((res) => res.json())
      .then((data) => {
        if (data.recommendation) setRecommendation(data.recommendation);
      })
      .catch((err) => console.error('Failed to load recommendation:', err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Title */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 rounded-lg">
            <Lightbulb className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              "What Should I Study Now?" AI Engine
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Data-backed recommendation engine synthesizing PYQ frequency trends, assessment weak spots, and schedule proximity.
            </p>
          </div>
        </div>
      </div>

      {/* Hero Recommendation Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm space-y-6">
        {loading ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-3 text-indigo-600" />
            <p className="text-sm font-medium">Analyzing database topics & test performance...</p>
          </div>
        ) : (
          <>
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Immediate Priority Focus
              </span>
            </div>

            <div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {recommendation?.recommendedTopic || 'Upload Syllabus to Get Started'}
              </h2>
              <p className="text-sm text-slate-600 dark:text-amber-200/80 mt-1">
                {recommendation?.priorityReason ||
                  'Upload your syllabus in Module 1 to allow Padhai AI to calculate exact topic recommendations.'}
              </p>
            </div>

            {recommendation?.actionableSteps && (
              <div className="space-y-3 pt-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Recommended Action Plan:
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {recommendation.actionableSteps.map((step: string, idx: number) => (
                    <div
                      key={idx}
                      className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-start space-x-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Direct Action Links */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-4">
              <Link
                href="/dashboard/teacher"
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-lg transition-colors flex items-center space-x-2 shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Ask AI Teacher About This Topic</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/dashboard/assessment"
                className="px-5 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-semibold text-sm rounded-lg transition-colors flex items-center space-x-2 border border-slate-200 dark:border-slate-700"
              >
                <FileQuestion className="w-4 h-4" />
                <span>Generate Test on This Topic</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

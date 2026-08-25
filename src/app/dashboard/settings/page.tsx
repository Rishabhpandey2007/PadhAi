'use client';

import React from 'react';
import { Settings as SettingsIcon, ShieldCheck } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Title */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-brand-50 dark:bg-brand-950 text-brand-600 rounded-lg">
            <SettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Platform Settings
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              General platform preferences for Padhai.
            </p>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center space-x-2.5 mb-2">
          <div className="p-2 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">AI Engine Status</h2>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 pl-11">
          All AI-powered features are active and configured by the platform. No setup required.
        </p>
      </div>
    </div>
  );
}
'use client';

import React, { useEffect, useState } from 'react';
import { FileText, Upload, Sparkles, Loader2, AlertCircle, BarChart2, X } from 'lucide-react';

interface Topic {
  id: string;
  topicName: string;
  frequency: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  category: string;
}

export default function SyllabusAnalyzerPage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [syllabusFile, setSyllabusFile] = useState<File | null>(null);
  const [pyqFiles, setPyqFiles] = useState<File[]>([]);
  const [syllabusText, setSyllabusText] = useState('');
  const [pyqText, setPyqText] = useState('');

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/analyzer')
      .then((res) => res.json())
      .then((data) => {
        if (data.topics) setTopics(data.topics);
      })
      .catch((err) => console.error('Failed to fetch topics:', err))
      .finally(() => setInitialLoading(false));
  }, []);

  const handlePyqFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFiles = Array.from(e.target.files || []);
    if (newFiles.length === 0) return;

    setPyqFiles((prev) => {
      // Avoid adding exact duplicates (same name + size) if the user selects again
      const existingKeys = new Set(prev.map((f) => `${f.name}-${f.size}`));
      const deduped = newFiles.filter((f) => !existingKeys.has(`${f.name}-${f.size}`));
      return [...prev, ...deduped];
    });

    // Reset the input so selecting the same file(s) again still fires onChange
    e.target.value = '';
  };

  const removePyqFile = (index: number) => {
    setPyqFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!syllabusFile && !syllabusText.trim()) {
      setError('Please select a syllabus PDF file or paste syllabus text.');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    if (syllabusFile) formData.append('syllabus', syllabusFile);
    pyqFiles.forEach((file) => formData.append('pyq', file));
    if (syllabusText) formData.append('syllabusText', syllabusText);
    if (pyqText) formData.append('pyqText', pyqText);

    try {
      const res = await fetch('/api/analyzer', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze documents.');

      setTopics(data.topics || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800">
            HIGH PRIORITY
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            MEDIUM
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            LOW
          </span>
        );
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Title */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              AI Syllabus & PYQ Analyzer
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload syllabus and previous year questions (PYQs) to generate topic frequency counts & priority heatmaps.
            </p>
          </div>
        </div>
      </div>

      {/* Upload Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-brand-600" /> Upload PDF Files or Paste Text
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleAnalyze} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Syllabus Upload */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                1. Syllabus Document (PDF or Text)
              </label>
              <input
                type="file"
                accept=".pdf"
                onChange={(e) => setSyllabusFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-slate-800 dark:file:text-slate-300 cursor-pointer"
              />
              <textarea
                rows={3}
                placeholder="Or paste raw syllabus topics here..."
                value={syllabusText}
                onChange={(e) => setSyllabusText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            {/* PYQ Upload */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                2. Previous Year Questions (PYQs — PDF or Text, multiple allowed)
              </label>
              <input
                type="file"
                accept=".pdf"
                multiple
                onChange={handlePyqFilesChange}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-slate-800 dark:file:text-slate-300 cursor-pointer"
              />

              {pyqFiles.length > 0 && (
                <ul className="space-y-1.5">
                  {pyqFiles.map((file, idx) => (
                    <li
                      key={`${file.name}-${file.size}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      <span className="flex items-center gap-1.5 min-w-0 text-slate-700 dark:text-slate-300">
                        <FileText className="w-3.5 h-3.5 flex-shrink-0 text-slate-400" />
                        <span className="truncate">{file.name}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removePyqFile(idx)}
                        className="flex-shrink-0 p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <textarea
                rows={3}
                placeholder="Or paste previous exam questions here..."
                value={pyqText}
                onChange={(e) => setPyqText(e.target.value)}
                className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Extracting Text & Analyzing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Run AI Topic Analysis</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Analysis Results Table / Heatmap */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-brand-600" /> Extracted Topic Importance Heatmap
          </h2>
          <span className="text-xs text-slate-500">{topics.length} Topics Stored in Database</span>
        </div>

        {initialLoading ? (
          <div className="py-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-xs">Loading stored topics...</p>
          </div>
        ) : topics.length === 0 ? (
          <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Syllabus Analyzed Yet</h3>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-sm mx-auto">
              Upload your syllabus and PYQ documents above to generate real frequency counts and priority levels.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Topic Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">PYQ Frequency</th>
                  <th className="py-3 px-4">Priority Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                {topics.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-slate-900 dark:text-slate-100">{t.topicName}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500 dark:text-slate-400">{t.category}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-slate-900 dark:text-white">{t.frequency}</span>
                        <div className="w-24 bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                          <div
                            className="bg-brand-500 h-2 rounded-full"
                            style={{ width: `${Math.min(t.frequency * 10, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{getPriorityBadge(t.priority)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useState } from 'react';
import { FileQuestion, Upload, Sparkles, Download, CheckCircle2, Loader2, AlertCircle, PlayCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';

interface Question {
  id: string;
  type: 'MCQ' | 'SHORT' | 'LONG';
  questionText: string;
  optionsJson?: string | null;
  answer: string;
  explanation: string;
  difficulty: string;
}

interface Assessment {
  id: string;
  title: string;
  subject: string;
  questions: Question[];
  createdAt: string;
}

export default function AssessmentGeneratorPage() {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [activeTab, setActiveTab] = useState<'ALL' | 'MCQ' | 'SHORT' | 'LONG'>('ALL');

  // Generator form states
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Computer Science');
  const [textInput, setTextInput] = useState('');
  const [file, setFile] = useState<File | null>(null);

  // Interactive Quiz mode states
  const [quizMode, setQuizMode] = useState(false);
  const [userAnswers, setUserAnswers] = useState<{ [qId: string]: string }>({});
  const [quizResult, setQuizResult] = useState<any>(null);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAssessments();
  }, []);

  const fetchAssessments = async () => {
    try {
      const res = await fetch('/api/assessment');
      const data = await res.json();
      if (data.assessments) {
        setAssessments(data.assessments);
        if (data.assessments.length > 0 && !selectedAssessment) {
          setSelectedAssessment(data.assessments[0]);
        }
      }
    } catch (err) {
      console.error('Failed to fetch assessments:', err);
    } finally {
      setInitialLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!file && !textInput.trim()) {
      setError('Please upload a PDF or enter a topic text.');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('title', title || 'Custom AI Assessment');
    formData.append('subject', subject);
    if (file) formData.append('file', file);
    if (textInput) formData.append('text', textInput);

    try {
      const res = await fetch('/api/assessment', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate assessment.');

      setSelectedAssessment(data.assessment);
      fetchAssessments();
      setTextInput('');
      setFile(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (!selectedAssessment) return;

    try {
      const res = await fetch('/api/assessment/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assessmentId: selectedAssessment.id,
          answers: userAnswers,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit quiz attempt.');

      setQuizResult(data.attempt);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const exportAsPDF = () => {
    if (!selectedAssessment) return;

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(selectedAssessment.title, 14, 20);
    doc.setFontSize(10);
    doc.text(`Subject: ${selectedAssessment.subject} | Generated via Padhai AI`, 14, 27);
    doc.setLineWidth(0.5);
    doc.line(14, 30, 196, 30);

    let y = 40;
    selectedAssessment.questions.forEach((q, idx) => {
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
      doc.setFontSize(11);
      doc.text(`Q${idx + 1} [${q.type} - ${q.difficulty}]: ${q.questionText}`, 14, y);
      y += 8;

      if (q.type === 'MCQ' && q.optionsJson) {
        const options = JSON.parse(q.optionsJson);
        options.forEach((opt: string) => {
          doc.setFontSize(9);
          doc.text(`  • ${opt}`, 18, y);
          y += 6;
        });
      }

      doc.setFontSize(9);
      doc.text(`Answer Key: ${q.answer}`, 14, y);
      y += 10;
    });

    doc.save(`${selectedAssessment.title.replace(/\s+/g, '_')}_Assessment.pdf`);
  };

  const exportAsText = () => {
    if (!selectedAssessment) return;
    let content = `TITLE: ${selectedAssessment.title}\nSUBJECT: ${selectedAssessment.subject}\n\n`;

    selectedAssessment.questions.forEach((q, idx) => {
      content += `Q${idx + 1} [${q.type} - ${q.difficulty}]: ${q.questionText}\n`;
      if (q.type === 'MCQ' && q.optionsJson) {
        const opts = JSON.parse(q.optionsJson);
        opts.forEach((o: string) => (content += `  - ${o}\n`));
      }
      content += `ANSWER: ${q.answer}\nEXPLANATION: ${q.explanation}\n\n`;
    });

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedAssessment.title.replace(/\s+/g, '_')}.txt`;
    a.click();
  };

  const filteredQuestions = selectedAssessment?.questions.filter((q) =>
    activeTab === 'ALL' ? true : q.type === activeTab
  ) || [];

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Title */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-lg">
            <FileQuestion className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              AI Assessment Generator
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Generate MCQs, Short Questions, Long Questions, and Answer Keys from your syllabus material. Take interactive tests to record real DB analytics.
            </p>
          </div>
        </div>
      </div>

      {/* Generator Form */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Upload className="w-4 h-4 text-amber-600" /> Create New Assessment
        </h2>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Assessment Title
              </label>
              <input
                type="text"
                placeholder="e.g. Midterm Operating Systems Quiz"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Subject Category
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Topic Text or PDF Document
            </label>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 dark:file:bg-slate-800 dark:file:text-slate-300 cursor-pointer mb-2"
            />
            <textarea
              rows={3}
              placeholder="Or paste chapter text/topic notes here..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold transition-colors flex items-center space-x-2 disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Questions...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Generate AI Test Paper</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Assessment Display & Quiz Mode */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm">
        {selectedAssessment ? (
          <div className="space-y-6">
            {/* Top Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4 gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">{selectedAssessment.title}</h2>
                <p className="text-xs text-slate-500">
                  Subject: {selectedAssessment.subject} • {selectedAssessment.questions.length} Questions
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    setQuizMode(!quizMode);
                    setQuizResult(null);
                  }}
                  className="px-3.5 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 text-xs font-semibold hover:bg-emerald-100 flex items-center space-x-1.5"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>{quizMode ? 'View Question Key' : 'Take Interactive Quiz'}</span>
                </button>

                <button
                  onClick={exportAsPDF}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>

                <button
                  onClick={exportAsText}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>TXT</span>
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            {!quizMode && (
              <div className="flex space-x-2 border-b border-slate-200 dark:border-slate-800 pb-2">
                {(['ALL', 'MCQ', 'SHORT', 'LONG'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors ${
                      activeTab === tab
                        ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                        : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            )}

            {/* Interactive Quiz Mode View */}
            {quizMode ? (
              <div className="space-y-6">
                {quizResult && (
                  <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200">
                    <h3 className="font-bold text-base flex items-center gap-2">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Quiz Completed!
                    </h3>
                    <p className="text-sm mt-1">
                      Score: <span className="font-bold">{quizResult.score} / {quizResult.total}</span> (
                      {Math.round(quizResult.percentage)}%) — Saved to database performance metrics.
                    </p>
                  </div>
                )}

                {filteredQuestions.map((q, idx) => {
                  const options = q.type === 'MCQ' && q.optionsJson ? JSON.parse(q.optionsJson) : [];
                  return (
                    <div key={q.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                          Question {idx + 1} ({q.type})
                        </span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {q.difficulty}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.questionText}</p>

                      {q.type === 'MCQ' ? (
                        <div className="space-y-2 mt-2">
                          {options.map((opt: string, i: number) => (
                            <label
                              key={i}
                              className={`flex items-center space-x-3 p-3 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                                userAnswers[q.id] === opt
                                  ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-500 text-amber-900 dark:text-amber-100'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q_${q.id}`}
                                value={opt}
                                checked={userAnswers[q.id] === opt}
                                onChange={() => setUserAnswers({ ...userAnswers, [q.id]: opt })}
                                className="accent-amber-600"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <textarea
                          rows={2}
                          placeholder="Type your answer..."
                          value={userAnswers[q.id] || ''}
                          onChange={(e) => setUserAnswers({ ...userAnswers, [q.id]: e.target.value })}
                          className="w-full p-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                        />
                      )}
                    </div>
                  );
                })}

                <button
                  onClick={handleQuizSubmit}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-lg shadow-sm"
                >
                  Submit Quiz & Record Score
                </button>
              </div>
            ) : (
              /* Regular Question & Answer Key View */
              <div className="space-y-4">
                {filteredQuestions.map((q, idx) => {
                  const options = q.type === 'MCQ' && q.optionsJson ? JSON.parse(q.optionsJson) : [];
                  return (
                    <div key={q.id} className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-800/30 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-600 uppercase tracking-wider">
                          Q{idx + 1} • {q.type}
                        </span>
                        <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                          {q.difficulty}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{q.questionText}</p>

                      {q.type === 'MCQ' && options.length > 0 && (
                        <ul className="list-disc ml-5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                          {options.map((opt: string, i: number) => (
                            <li key={i}>{opt}</li>
                          ))}
                        </ul>
                      )}

                      <div className="mt-3 p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/40 text-xs text-emerald-900 dark:text-emerald-200">
                        <span className="font-bold">Answer Key:</span> {q.answer}
                        <p className="mt-1 text-slate-600 dark:text-slate-400">{q.explanation}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="py-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <FileQuestion className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">No Assessment Selected</h3>
            <p className="text-xs text-slate-500 dark:text-slate-500 mt-1 max-w-sm mx-auto">
              Fill out the form above to generate your first AI assessment with MCQs and answer key.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, Trash2, Loader2, Sparkles, User, Bot } from 'lucide-react';
import { VoiceAssistant } from '@/components/voice-assistant';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

export default function AITeacherPage() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/chat')
      .then((res) => res.json())
      .then((data) => {
        if (data.messages) setMessages(data.messages);
      })
      .catch((err) => console.error('Failed to load chat history:', err))
      .finally(() => setInitialLoading(false));
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (e?: React.FormEvent, questionText?: string) => {
    if (e) e.preventDefault();
    const query = (questionText || input).trim();
    if (!query || loading) return;

    setInput('');
    setLoading(true);

    // Optimistic user message append
    const tempUserMsg: ChatMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: query,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: query }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI Teacher failed to respond.');

      if (data.message) {
        setMessages((prev) => [...prev.filter((m) => m.id !== tempUserMsg.id), tempUserMsg, data.message]);
      }
    } catch (err: any) {
      alert(err.message || 'Failed to send message.');
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!confirm('Are you sure you want to clear chat history?')) return;
    await fetch('/api/chat', { method: 'DELETE' });
    setMessages([]);
  };

  const handleVoiceInput = (transcript: string) => {
    if (transcript) {
      handleSend(undefined, transcript);
    }
  };

  // Helper to format simple markdown output in tutor messages
  const renderFormattedContent = (content: string) => {
    return content.split('\n').map((line, idx) => {
      if (line.startsWith('# ')) {
        return <h2 key={idx} className="font-bold text-base mt-2 mb-1">{line.replace('# ', '')}</h2>;
      }
      if (line.startsWith('## ')) {
        return <h3 key={idx} className="font-semibold text-sm mt-2 mb-1">{line.replace('## ', '')}</h3>;
      }
      if (line.startsWith('- ') || line.startsWith('* ')) {
        return <li key={idx} className="ml-4 list-disc text-xs leading-relaxed">{line.substring(2)}</li>;
      }
      if (line.trim() === '') {
        return <div key={idx} className="h-2" />;
      }
      return <p key={idx} className="text-xs leading-relaxed mb-1">{line}</p>;
    });
  };

  const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant')?.content;

  return (
    <div className="space-y-6 max-w-5xl mx-auto flex flex-col h-[calc(100vh-8rem)]">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-lg">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Friendly AI Teacher
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ask doubts via text or voice (STT). Listen to explanations with browser TTS voice output.
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            onClick={handleClearHistory}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear History</span>
          </button>
        )}
      </div>

      {/* Chat Messages Container */}
      <div className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 overflow-y-auto space-y-4 shadow-sm">
        {initialLoading ? (
          <div className="py-16 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-xs">Loading chat history...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 text-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <Bot className="w-12 h-12 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">
              Hi! I'm your Padhai AI Tutor.
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Ask me anything about your syllabus or weak topics! Example: "Explain recursion with a simple real-world analogy."
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start space-x-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="p-2 bg-purple-600 text-white rounded-lg flex-shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-2xl rounded-xl p-4 text-sm shadow-sm ${
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white rounded-tr-none'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-tl-none border border-slate-200 dark:border-slate-700'
                }`}
              >
                {msg.role === 'user' ? (
                  <p className="text-xs leading-relaxed">{msg.content}</p>
                ) : (
                  <div>{renderFormattedContent(msg.content)}</div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="p-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg flex-shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center space-x-3 text-slate-400">
            <div className="p-2 bg-purple-600 text-white rounded-lg">
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl flex items-center space-x-2 text-xs">
              <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
              <span>Padhai AI Teacher is thinking...</span>
            </div>
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Input Bar */}
      <form onSubmit={(e) => handleSend(e)} className="flex items-center space-x-3">
        <VoiceAssistant onSpeechResult={handleVoiceInput} textToSpeak={lastAssistantMessage} />

        <input
          type="text"
          placeholder="Ask a doubt or speak your question..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          className="flex-1 px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 shadow-sm"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-sm font-semibold transition-colors flex items-center space-x-2 disabled:opacity-50 shadow-sm"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}

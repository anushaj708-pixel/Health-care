import { useState, type FormEvent } from 'react';
import { Info, MessageSquare, RotateCcw, Send } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { ChatMessage } from '../types.ts';

const STARTER_QUESTIONS = [
  'What do fasting blood glucose and HbA1c measure?',
  'How can I prepare for an upcoming cardiology checkup?',
  'What helps distinguish a common cold from seasonal allergies?',
  'What should I track when monitoring blood pressure at home?',
];

export function HealthChatbotView() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am the MedPulse health information assistant. Ask me general questions about symptoms, lab terms, preventive care, or common medications. Remember, my answers are educational support and do not replace a licensed physician.',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitQuestion = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));
      const res = await api.sendHealthChat(apiMessages);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach AI health assistant. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(input);
  };

  const handleReset = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content:
          'Hello! I am the MedPulse health information assistant. Ask me general questions about symptoms, lab terms, preventive care, or common medications.',
        createdAt: new Date().toISOString(),
      },
    ]);
    setError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <span className="font-semibold">Informational Health Support:</span> Responses from the
          AI Health Assistant are for general health education only and do not replace professional
          medical diagnosis or treatment.
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Chat Window */}
        <section className="flex h-[560px] flex-col rounded-xl border border-slate-200 bg-white lg:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-teal-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                AI Health Assistant
              </h2>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              New Chat
            </button>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-teal-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                  Drafting general health guidance...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 p-4"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a general health, lab test, or preventive care question..."
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </section>

        {/* Suggested Topics */}
        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Common Health Questions
          </h3>
          <p className="text-xs leading-relaxed text-slate-500">
            Select a topic below or type your own question to learn about lab values, healthy
            habits, and preparing for doctor visits.
          </p>
          <div className="space-y-2">
            {STARTER_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => submitQuestion(q)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

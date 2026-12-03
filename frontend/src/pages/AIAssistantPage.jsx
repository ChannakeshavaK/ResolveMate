import { useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import DemoBanner from '../components/DemoBanner';
import { api } from '../services/api';

const STARTER_PROMPTS = [
  'Why did my UPI transaction fail?',
  'What should I do if money is deducted but not received?',
  'How do I dispute a duplicate payment?',
  'What evidence is required for a payment dispute?',
  'How can I track my dispute?',
];

export default function AIAssistantPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text:
        "Hello! I'm ResolveMate AI Assistant. Ask me anything about failed UPI transfers, duplicate payments, missing refunds, required evidence, or enter a simulated Transaction/Dispute ID (like TXN20261102 or DSP-2026-1001) to check its demo status.",
      mode: 'ready',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const sendPrompt = async (text) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.sendChatMessage(trimmed);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: res.reply, mode: res.mode },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Sorry, I couldn't reach the backend assistant (${err.message}).`,
          mode: 'error',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendPrompt(input);
  };

  return (
    <div className="space-y-6">
      <DemoBanner />

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Suggested Questions */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">Quick Questions</h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Click a question to test the AI Assistant:
          </p>
          <div className="mt-4 space-y-2">
            {STARTER_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendPrompt(q)}
                disabled={loading}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex h-[600px] flex-col rounded-2xl border border-slate-200 bg-white shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">ResolveMate AI Assistant</h2>
                <p className="text-[11px] text-slate-500">
                  Digital payment dispute guidance & simulated ledger lookup
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-6">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 ${
                  msg.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <User className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                </div>

                <div
                  className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                  {msg.mode && msg.role === 'assistant' && msg.mode !== 'ready' && (
                    <p className="mt-2 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                      Engine: {msg.mode}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Bot className="h-4 w-4 animate-pulse text-indigo-600" />
                <span>Thinking...</span>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-3 border-t border-slate-100 p-4"
          >
            <input
              type="text"
              placeholder="Ask about UPI failures, duplicate payments, refunds, or a TXN ID..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

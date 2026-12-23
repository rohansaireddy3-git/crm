import React, { useMemo, useState } from 'react';
import { Bot, Send, User } from 'lucide-react';
import { useCrm } from '../../context/CrmContext';
import { CopilotResponse, generateSimulatedCopilotResponse } from '../../services/simulatedCopilot';
import { formatINRCompact, getTodayISO } from '../../utils/formatters';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  highlights?: string[];
  actionLeadIds?: string[];
  timestamp: string;
}

const SUGGESTED_PROMPTS = [
  'Which leads should our sales team follow up with today?',
  'Which representative has the highest conversion rate?',
  "Show properties matching a customer's ₹80 lakh budget.",
  'Which lead sources generate the most bookings?',
  'Identify leads that have not been contacted recently.',
];

export function AiCopilotView() {
  const { data, visibleLeads, setSelectedLeadId, setActiveNav } = useCrm();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const initial: CopilotResponse = generateSimulatedCopilotResponse(
      'Which leads should our sales team follow up with today?',
      data
    );
    return [
      {
        id: 'msg-welcome',
        sender: 'assistant',
        text: 'Hello! I am your EstateFlow Sales Copilot. Ask me about daily follow-up priorities, rep conversion rates, property budget matches, or overdue collections.',
        highlights: initial.highlights.slice(0, 3),
        actionLeadIds: initial.actionLeadIds,
        timestamp: 'Now',
      },
    ];
  });

  const today = getTodayISO();

  const liveInsights = useMemo(() => {
    const followUpsDue = visibleLeads.filter(
      (l) => l.nextFollowUp <= today && l.status !== 'BOOKED' && l.status !== 'LOST'
    );
    const hotDeals = visibleLeads.filter((l) => l.status === 'NEGOTIATION');
    const budget80LProps = data.properties.filter(
      (p) => p.minPrice <= 8800000 && p.maxPrice >= 5600000 && p.availableUnits > 0
    );
    const staleCount = visibleLeads.filter((l) => {
      if (l.status === 'BOOKED' || l.status === 'LOST') return false;
      const diff =
        (new Date(today).getTime() - new Date(l.lastContacted).getTime()) / (1000 * 60 * 60 * 24);
      return diff >= 7;
    }).length;

    return {
      followUpsDueCount: followUpsDue.length,
      hotDealsCount: hotDeals.length,
      hotDealsVal: hotDeals.reduce((s, l) => s + l.budget, 0),
      budget80LProps,
      staleCount,
    };
  }, [visibleLeads, data.properties, today]);

  const sendQuery = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: 'Just now',
    };

    const reply = generateSimulatedCopilotResponse(trimmed, data);
    const botMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      text: reply.answer,
      highlights: reply.highlights,
      actionLeadIds: reply.actionLeadIds,
      timestamp: 'Simulated',
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    setInput('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuery(input);
  };

  return (
    <div className="space-y-5">
      {/* Header + Clear Simulated Mode Distinction */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">AI Sales Copilot</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Conversational sales intelligence grounded in your live CRM inventory, leads, and bookings.
          </p>
        </div>
        <div className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-700 shrink-0">
          Prototype Engine: Simulated Local CRM Analytics
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chat Panel */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col h-[calc(100vh-230px)] min-h-[520px]">
          {/* Suggested Questions Bar */}
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 rounded-t-xl">
            <div className="text-[11px] font-semibold text-slate-500 mb-2">
              Suggested Executive Queries
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuery(prompt)}
                  className="px-2.5 py-1 text-xs bg-white border border-slate-200 rounded-md text-slate-700 hover:border-blue-400 hover:text-blue-700 transition-colors text-left"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'assistant' && (
                  <div className="h-8 w-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  <p className="font-medium">{msg.text}</p>

                  {msg.highlights && msg.highlights.length > 0 && (
                    <ul className="mt-2.5 space-y-1.5 border-t border-slate-200/80 pt-2.5">
                      {msg.highlights.map((h, i) => (
                        <li key={i} className="text-slate-700 flex items-start gap-2">
                          <span className="font-mono text-[11px] text-blue-700 shrink-0">
                            {i + 1}.
                          </span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {msg.actionLeadIds && msg.actionLeadIds.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200/80 flex flex-wrap gap-1.5">
                      {msg.actionLeadIds.map((lid) => {
                        const l = visibleLeads.find((item) => item.id === lid);
                        if (!l) return null;
                        return (
                          <button
                            key={lid}
                            type="button"
                            onClick={() => setSelectedLeadId(lid)}
                            className="px-2.5 py-1 text-[11px] font-medium bg-white border border-slate-300 rounded-md text-blue-700 hover:bg-blue-50"
                          >
                            Open {l.customerName}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {msg.sender === 'user' && (
                  <div className="h-8 w-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about follow-ups, ₹80L properties, rep conversion, or stale leads..."
              className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 inline-flex items-center gap-1.5 shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Ask Copilot</span>
            </button>
          </form>
        </div>

        {/* Right Side: Live Insight Cards */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-900">Follow-up Suggestions</div>
            <p className="text-xs text-slate-600">
              <strong className="font-mono text-slate-900">{liveInsights.followUpsDueCount}</strong>{' '}
              leads have follow-ups due today, and{' '}
              <strong className="font-mono text-red-700">{liveInsights.staleCount}</strong> active
              leads have not been contacted in 7+ days.
            </p>
            <button
              type="button"
              onClick={() => sendQuery('Which leads should our sales team follow up with today?')}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              View daily call queue →
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-900">Late-Stage Deal Insights</div>
            <p className="text-xs text-slate-600">
              <strong className="font-mono text-slate-900">{liveInsights.hotDealsCount}</strong>{' '}
              buyers in active Negotiation worth{' '}
              <strong className="font-mono text-slate-900">
                {formatINRCompact(liveInsights.hotDealsVal)}
              </strong>
              .
            </p>
            <button
              type="button"
              onClick={() => setActiveNav('sales-pipeline')}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Inspect Sales Pipeline →
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Property Matching (₹80 Lakh Segment)
            </div>
            <div className="space-y-1.5">
              {liveInsights.budget80LProps.map((p) => (
                <div key={p.id} className="text-xs text-slate-600 flex justify-between">
                  <span className="truncate pr-2 font-medium text-slate-800">{p.projectName}</span>
                  <span className="font-mono text-slate-500 shrink-0">
                    {p.availableUnits} avail
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => sendQuery("Show properties matching a customer's ₹80 lakh budget.")}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Run budget match analysis →
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-900">Sales Performance Insight</div>
            <p className="text-xs text-slate-600">
              Analyze individual representative conversion rates and top-performing acquisition channels.
            </p>
            <button
              type="button"
              onClick={() => sendQuery('Which representative has the highest conversion rate?')}
              className="text-xs font-medium text-blue-700 hover:underline"
            >
              Compare rep conversion →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

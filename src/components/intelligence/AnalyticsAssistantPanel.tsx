import { useState, type FormEvent } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { useSnackStop } from '../../context/useSnackStop';
import { answerAnalyticsQuestion } from '../../utils/demandIntelligence';

const ADMIN_PROMPTS = [
  'What is the busiest food ordering period?',
  'Which food items are most popular?',
  'What should I prepare more of tomorrow?',
  'Which location has the highest demand?',
  'How is The Frankie Stop performing?',
];

const OPERATOR_PROMPTS = [
  'What is the busiest food ordering period?',
  'Which food items are most popular?',
  'What should I prepare more of tomorrow?',
  'How is my food van performing?',
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
}

export function AnalyticsAssistantPanel({
  scope,
  scopedVanId,
}: {
  scope: 'admin' | 'operator';
  scopedVanId?: string;
}) {
  const {
    orders,
    products,
    vans,
    callRequests,
    campusLocations,
    includeTestSamplesInIntel,
  } = useSnackStop();

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text:
        scope === 'admin'
          ? 'Rule-Based Analytics Assistant ready. Ask about peak hours, popular items, location demand, forecasts, or food van performance.'
          : 'Rule-Based Van Assistant ready (scoped strictly to your food van). Ask about your peak hours, top items, or prep forecast.',
    },
  ]);

  const askQuestion = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const reply = answerAnalyticsQuestion({
      question: trimmed,
      scope,
      scopedVanId,
      orders,
      products,
      vans,
      callRequests,
      managedLocations: campusLocations,
      includeTestSamples: includeTestSamplesInIntel,
    });

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: trimmed },
      { id: `a-${Date.now() + 1}`, sender: 'assistant', text: reply },
    ]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    askQuestion(input);
  };

  const suggestions = scope === 'admin' ? ADMIN_PROMPTS : OPERATOR_PROMPTS;

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 overflow-hidden">
      <div className="px-5 py-3.5 border-b border-neutral-200 bg-[#FFF8F2]/70 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#242424] text-[#FC8019] flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-extrabold text-[#242424]">
              SnackStop Analytics Assistant
            </h3>
            <p className="text-[11px] text-neutral-500">
              Rule-based analytics interpreter grounded in live records (no
              external LLM)
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#6B21A8]/10 text-[#6B21A8] text-[10px] font-bold">
          <Sparkles className="w-3 h-3" />
          Rule-Based Engine
        </span>
      </div>

      {/* Suggested Prompts */}
      <div className="px-5 py-3 border-b border-neutral-100 flex flex-wrap gap-1.5">
        {suggestions.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => askQuestion(prompt)}
            className="px-2.5 py-1 rounded-lg bg-[#F5F5F5] hover:bg-[#FFF8F2] hover:text-[#FC8019] border border-transparent hover:border-[#FC8019]/30 text-[11px] font-semibold text-[#242424] transition-colors cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="p-4 space-y-2.5 max-h-64 overflow-y-auto bg-[#F5F5F5]/30">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${
              m.sender === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                m.sender === 'user'
                  ? 'bg-[#FC8019] text-white font-semibold'
                  : 'bg-white border border-neutral-200 text-[#242424]'
              }`}
            >
              {m.text}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-neutral-200 bg-white flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about peak hours, popular items, or demand forecasts..."
          aria-label="Ask analytics question"
          className="flex-1 px-3.5 py-2 rounded-xl bg-[#F5F5F5] text-xs sm:text-sm focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FC8019]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#FC8019] text-white text-xs font-bold transition-colors cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          Ask
        </button>
      </form>
    </div>
  );
}

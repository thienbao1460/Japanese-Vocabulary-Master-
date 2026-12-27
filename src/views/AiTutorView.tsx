import { useRef, useState } from 'react';
import { Bot, Loader2, Send, Trash2 } from 'lucide-react';
import { GrammarSection, TutorMessage, VocabItem } from '../types';

interface AiTutorViewProps {
  vocab: VocabItem[];
  grammar: GrammarSection[];
}

const QUICK_PROMPTS = [
  'Giải thích nghĩa, Kanji và cách phát âm của từ đang chọn.',
  'Tạo 2 ví dụ câu tiếng Nhật đơn giản kèm Hiragana, Romaji và dịch Việt.',
  'Phân tích sự khác biệt dễ nhầm lẫn trong cách đọc Hiragana và Romaji.',
  'Tạo cho tôi 3 câu bài tập trắc nghiệm bổ sung từ bộ từ vựng Excel.',
];

export function AiTutorView({ vocab, grammar }: AiTutorViewProps) {
  const [messages, setMessages] = useState<TutorMessage[]>([]);
  const [input, setInput] = useState('');
  const [focusWordId, setFocusWordId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const focusWord = vocab.find((v) => v.id === focusWordId) ?? null;

  const sendMessage = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || loading) return;

    const userMsg: TutorMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content,
      createdAt: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

    try {
      const response = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: content,
          history: messages.slice(-8).map((m) => ({ role: m.role, content: m.content })),
          vocabContext: vocab.slice(0, 120).map((v) => ({
            kanji: v.kanji,
            hiragana: v.hiragana,
            romaji: v.romaji,
            meaning: v.meaning,
            note: v.note,
            category: v.category,
          })),
          grammarContext: grammar.slice(0, 20).map((g) => ({
            title: g.title,
            category: g.category,
            headers: g.headers,
            rows: g.rows.slice(0, 10),
            notes: g.notes.slice(0, 4),
          })),
          focusWord: focusWord
            ? {
                kanji: focusWord.kanji,
                hiragana: focusWord.hiragana,
                romaji: focusWord.romaji,
                meaning: focusWord.meaning,
                note: focusWord.note,
              }
            : null,
        }),
      });

      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !data.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            content: data.error || 'AI Tutor gặp lỗi khi phản hồi. Vui lòng thử lại.',
            createdAt: Date.now(),
            error: true,
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            content: data.reply!,
            createdAt: Date.now(),
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: 'Không thể kết nối tới máy chủ AI Tutor. Vui lòng kiểm tra kết nối mạng.',
          createdAt: Date.now(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 80);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8.5rem)] min-h-[540px] flex flex-col rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#171A26] overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-sky-400 text-white flex items-center justify-center shrink-0">
            <Bot className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 truncate">
              Sensei AI Tutor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Ưu tiên dữ liệu Excel ({vocab.length} từ · {grammar.length} mục ngữ pháp)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {vocab.length > 0 && (
            <select
              value={focusWordId}
              onChange={(e) => setFocusWordId(e.target.value)}
              className="max-w-[210px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200 font-jp"
            >
              <option value="">Chọn từ trọng tâm...</option>
              {vocab.slice(0, 200).map((v) => (
                <option key={v.id} value={v.id}>
                  {v.kanji || v.hiragana} — {v.meaning.slice(0, 24)}
                </option>
              ))}
            </select>
          )}
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              aria-label="Xóa hội thoại"
              className="p-2 rounded-xl text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-5 py-6">
            <div className="w-12 h-12 rounded-2xl bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300 flex items-center justify-center">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-slate-100 mb-1">
                Hỏi Sensei AI bất cứ điều gì về tiếng Nhật
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Giải thích nghĩa, phân tích Kanji, hướng dẫn phát âm, giải thích ngữ pháp hoặc tạo bài tập bổ sung dựa trên bộ Excel của bạn.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full">
              {QUICK_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => void sendMessage(p)}
                  className="text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-violet-400 bg-slate-50/70 dark:bg-slate-900/40 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap font-jp ${
                    m.role === 'user'
                      ? 'bg-violet-600 text-white'
                      : m.error
                      ? 'bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-rose-700 dark:text-rose-300'
                      : 'bg-slate-100 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 bg-slate-100 dark:bg-slate-800/80 text-sm text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-violet-500" />
                  Sensei đang soạn lời giải thích...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-end gap-2 bg-slate-50/50 dark:bg-slate-900/30"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Hỏi về từ vựng, Kanji, cách đọc, ví dụ câu..."
          className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#171A26] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-semibold transition-colors shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Gửi</span>
        </button>
      </form>
    </div>
  );
}

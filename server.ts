import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '2mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface ContextVocabItem {
  kanji?: string;
  hiragana?: string;
  romaji?: string;
  meaning?: string;
  note?: string;
  category?: string;
}

interface ContextGrammarItem {
  title?: string;
  category?: string;
  headers?: string[];
  rows?: string[][];
  notes?: string[];
}

function formatDeckContext(
  vocab: ContextVocabItem[] = [],
  grammar: ContextGrammarItem[] = []
): string {
  const parts: string[] = [];

  if (vocab.length > 0) {
    const sample = vocab.slice(0, 120).map((v, i) => {
      const jp = [v.kanji, v.hiragana, v.romaji].filter(Boolean).join(' | ');
      const mean = [v.meaning, v.note].filter(Boolean).join(' — ');
      return `${i + 1}. ${jp} : ${mean}${v.category ? ` [${v.category}]` : ''}`;
    });
    parts.push(`=== DỮ LIỆU TỪ VỰNG EXCEL CỦA HỌC VIÊN (${vocab.length} từ, hiển thị tối đa ${sample.length}) ===\n${sample.join('\n')}`);
  } else {
    parts.push('=== DỮ LIỆU TỪ VỰNG EXCEL: Hiện chưa có từ vựng nào được nhập ===');
  }

  if (grammar.length > 0) {
    const gSample = grammar.slice(0, 20).map((g, i) => {
      const lines: string[] = [`${i + 1}. ${g.title ?? 'Ngữ pháp'} (${g.category ?? 'Chung'})`];
      if (Array.isArray(g.headers) && g.headers.length > 0) {
        lines.push(`   Cột: ${g.headers.join(' | ')}`);
      }
      if (Array.isArray(g.rows)) {
        g.rows.slice(0, 8).forEach((r) => {
          lines.push(`   - ${r.join(' | ')}`);
        });
      }
      if (Array.isArray(g.notes) && g.notes.length > 0) {
        lines.push(`   Ghi chú: ${g.notes.slice(0, 3).join(' ')}`);
      }
      return lines.join('\n');
    });
    parts.push(`=== DỮ LIỆU NGỮ PHÁP EXCEL CỦA HỌC VIÊN (${grammar.length} mục) ===\n${gSample.join('\n')}`);
  }

  return parts.join('\n\n');
}

app.post('/api/ai/tutor', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chưa tìm thấy GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const { message, history = [], vocabContext = [], grammarContext = [], focusWord = null } = req.body ?? {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi cho AI Tutor.' });
      return;
    }

    const deckContext = formatDeckContext(
      Array.isArray(vocabContext) ? vocabContext : [],
      Array.isArray(grammarContext) ? grammarContext : []
    );

    const focusBlock = focusWord
      ? `\nTỪ/MỤC ĐANG ĐƯỢC HỌC VIÊN CHỌN TRỌNG TÂM:\n- Kanji: ${focusWord.kanji || '(không có)'}\n- Hiragana: ${focusWord.hiragana || '(không có)'}\n- Romaji: ${focusWord.romaji || '(không có)'}\n- Nghĩa: ${focusWord.meaning || '(không có)'}\n- Ghi chú: ${focusWord.note || '(không có)'}\n`
      : '';

    const systemInstruction = `Bạn là Sensei AI — gia sư tiếng Nhật Nhật–Việt tận tâm, rõ ràng và chuẩn xác cho người Việt.

NGUYÊN TẮC BẮT BUỘC:
1. Ưu tiên sử dụng chính xác nghĩa, Kanji, Hiragana, Romaji và ngữ pháp có trong DỮ LIỆU EXCEL của học viên khi trả lời về các từ hoặc quy tắc thuộc bộ dữ liệu đó. KHÔNG tự ý thay đổi nghĩa gốc trong Excel.
2. Khi phân tích từ vựng: trình bày rõ ràng theo cấu trúc dễ đọc gồm Kanji (nếu có, kèm ý nghĩa từng chữ Hán/bộ thủ nếu phù hợp), Hiragana, Romaji, cách phát âm/trọng âm dễ hiểu, nghĩa tiếng Việt, và 1–2 câu ví dụ ngắn (kèm Hiragana + Romaji + dịch Việt).
3. Nếu học viên yêu cầu tạo bài tập bổ sung: tạo bài tập trắc nghiệm hoặc điền từ rõ ràng, kèm đáp án giải thích ở cuối.
4. Trả lời bằng tiếng Việt tự nhiên, súc tích, không lan man, định dạng dễ quét mắt (dùng gạch đầu dòng gọn gàng, không dùng cú pháp phức tạp).
5. Nếu không có dữ liệu Excel cho chủ đề được hỏi, hãy nói rõ là kiến thức bổ sung ngoài file Excel trước khi giải thích.

${deckContext}${focusBlock}`;

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      : [];

    const conversationText =
      safeHistory.length > 0
        ? `LỊCH SỬ HỘI THOẠI GẦN ĐÂY:\n${safeHistory
            .map((m) => `${m.role === 'user' ? 'Học viên' : 'Sensei AI'}: ${m.content.slice(0, 1200)}`)
            .join('\n')}\n\nCÂU HỎI MỚI CỦA HỌC VIÊN:\n${message.trim().slice(0, 2000)}`
        : message.trim().slice(0, 2000);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: systemInstruction,
      input: conversationText,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({ error: 'AI Tutor chưa trả về nội dung. Vui lòng thử lại.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    console.error('AI Tutor error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API.';
    res.status(500).json({ error: `Không thể gọi AI Tutor: ${msg}` });
  }
});

app.post('/api/ai/generate-exercise', async (req, res) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Chưa tìm thấy GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
      });
      return;
    }

    const { vocabContext = [], count = 3 } = req.body ?? {};
    const sample = Array.isArray(vocabContext) ? vocabContext.slice(0, 25) : [];
    if (sample.length === 0) {
      res.status(400).json({ error: 'Cần có ít nhất 1 từ vựng từ Excel để tạo bài tập bổ sung.' });
      return;
    }

    const safeCount = Math.max(1, Math.min(5, Number(count) || 3));
    const listText = sample
      .map((v: ContextVocabItem, i: number) => `${i + 1}. ${v.kanji || v.hiragana} (${v.hiragana} / ${v.romaji}) = ${v.meaning}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'Bạn là giáo viên tiếng Nhật tạo bài tập trắc nghiệm ngắn bằng tiếng Việt, ưu tiên dùng đúng các từ vựng học viên cung cấp.',
      input: `Hãy tạo ${safeCount} câu hỏi trắc nghiệm đa dạng (chọn nghĩa, điền từ vào câu, hoặc chọn cách đọc) chỉ sử dụng các từ sau:\n${listText}`,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              question: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correctIndex: { type: 'integer' },
              explanation: { type: 'string' },
            },
            required: ['question', 'options', 'correctIndex', 'explanation'],
          },
        },
      },
    });

    const raw = interaction.output_text?.trim() || '[]';
    const exercises = JSON.parse(raw);
    res.json({ exercises });
  } catch (err: unknown) {
    console.error('AI exercise error:', err);
    const msg = err instanceof Error ? err.message : 'Lỗi kết nối Gemini API.';
    res.status(500).json({ error: `Không thể tạo bài tập AI: ${msg}` });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();

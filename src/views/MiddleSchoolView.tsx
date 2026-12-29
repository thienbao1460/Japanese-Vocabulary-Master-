import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FileSpreadsheet,
  GraduationCap,
  RefreshCw,
  Search,
  Star,
  Upload,
  Volume2,
} from 'lucide-react';
import { GrammarSection, ThcsGrade, VocabDeck, VocabItem } from '../types';
import { getDeckGrade, stripDeckGrade, THCS_GRADES } from '../lib/deckGrade';
import { speakJapanese } from '../lib/tts';

interface MiddleSchoolViewProps {
  decks: VocabDeck[];
  vocab: VocabItem[];
  grammar: GrammarSection[];
  isAdmin: boolean;
  selectedGrade?: ThcsGrade;
  onSelectGrade?: (grade: ThcsGrade) => void;
  onRefreshPublic: () => void;
  onOpenImportForGrade: (grade: ThcsGrade) => void;
  onChangeDeckGrade: (deckId: string, grade: ThcsGrade) => Promise<void>;
  onToggleMastered: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

const GRADE_LABEL_JP: Record<ThcsGrade, string> = {
  6: '小学6年 / 中学準備',
  7: '中学1年',
  8: '中学2年',
  9: '中学3年',
};

export function MiddleSchoolView({
  decks,
  vocab,
  grammar,
  isAdmin,
  selectedGrade: controlledGrade,
  onSelectGrade,
  onRefreshPublic,
  onOpenImportForGrade,
  onChangeDeckGrade,
  onToggleMastered,
  onToggleFavorite,
}: MiddleSchoolViewProps) {
  const [internalGrade, setInternalGrade] = useState<ThcsGrade>(6);
  const selectedGrade = controlledGrade ?? internalGrade;
  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [activeSubTab, setActiveSubTab] = useState<'vocab' | 'grammar'>('vocab');
  const [search, setSearch] = useState('');
  const [updatingDeckId, setUpdatingDeckId] = useState<string | null>(null);

  const decksByGrade = useMemo(() => {
    const map: Record<ThcsGrade, VocabDeck[]> = { 6: [], 7: [], 8: [], 9: [] };
    for (const d of decks) {
      map[getDeckGrade(d)].push(d);
    }
    return map;
  }, [decks]);

  const gradeStats = useMemo(() => {
    const stats: Record<ThcsGrade, { deckCount: number; vocabCount: number; grammarCount: number }> = {
      6: { deckCount: 0, vocabCount: 0, grammarCount: 0 },
      7: { deckCount: 0, vocabCount: 0, grammarCount: 0 },
      8: { deckCount: 0, vocabCount: 0, grammarCount: 0 },
      9: { deckCount: 0, vocabCount: 0, grammarCount: 0 },
    };
    const deckGradeLookup = new Map<string, ThcsGrade>();
    for (const d of decks) {
      const g = getDeckGrade(d);
      deckGradeLookup.set(d.id, g);
      stats[g].deckCount += 1;
    }
    for (const v of vocab) {
      const g = deckGradeLookup.get(v.deckId);
      if (g) stats[g].vocabCount += 1;
    }
    for (const s of grammar) {
      const g = deckGradeLookup.get(s.deckId);
      if (g) stats[g].grammarCount += 1;
    }
    return stats;
  }, [decks, vocab, grammar]);

  const gradeDecks = decksByGrade[selectedGrade];

  const effectiveDeckId = useMemo(() => {
    if (selectedDeckId === 'all') return 'all';
    return gradeDecks.some((d) => d.id === selectedDeckId) ? selectedDeckId : 'all';
  }, [gradeDecks, selectedDeckId]);

  const activeDeckIds = useMemo(() => {
    if (effectiveDeckId === 'all') return new Set(gradeDecks.map((d) => d.id));
    return new Set([effectiveDeckId]);
  }, [effectiveDeckId, gradeDecks]);

  const gradeVocab = useMemo(
    () => vocab.filter((v) => activeDeckIds.has(v.deckId)),
    [vocab, activeDeckIds]
  );

  const gradeGrammar = useMemo(
    () => grammar.filter((g) => activeDeckIds.has(g.deckId)),
    [grammar, activeDeckIds]
  );

  const filteredVocab = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gradeVocab;
    return gradeVocab.filter(
      (v) =>
        v.kanji.toLowerCase().includes(q) ||
        v.hiragana.toLowerCase().includes(q) ||
        v.romaji.toLowerCase().includes(q) ||
        v.meaning.toLowerCase().includes(q) ||
        v.note.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
    );
  }, [gradeVocab, search]);

  const filteredGrammar = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gradeGrammar;
    return gradeGrammar.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.sheetName.toLowerCase().includes(q) ||
        g.notes.some((n) => n.toLowerCase().includes(q)) ||
        g.rows.some((r) => r.some((cell) => cell.toLowerCase().includes(q)))
    );
  }, [gradeGrammar, search]);

  const masteredInView = useMemo(
    () => gradeVocab.filter((v) => v.isMastered).length,
    [gradeVocab]
  );

  const handleSelectGrade = (grade: ThcsGrade) => {
    if (onSelectGrade) onSelectGrade(grade);
    else setInternalGrade(grade);
    setSelectedDeckId('all');
    setSearch('');
  };

  const handleDeckGradeChange = async (deckId: string, nextGrade: ThcsGrade) => {
    setUpdatingDeckId(deckId);
    try {
      await onChangeDeckGrade(deckId, nextGrade);
    } finally {
      setUpdatingDeckId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Grade Switcher */}
      <section className="rounded-2xl border theme-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
              <GraduationCap className="w-6 h-6 text-[var(--accent)]" />
              <span>Tiếng Nhật cấp 2 (THCS) · 中学校</span>
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Hiển thị trực tiếp các bộ bài Excel do Quản trị viên đăng tải, được phân chia riêng theo từng Lớp 6, 7, 8 và 9.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshPublic}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-xs font-semibold text-[var(--text-primary)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Làm mới online
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onOpenImportForGrade(selectedGrade)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                Tải file Excel lên Lớp {selectedGrade}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {THCS_GRADES.map((grade) => {
            const st = gradeStats[grade];
            const isActive = grade === selectedGrade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => handleSelectGrade(grade)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 hover:border-[var(--accent)]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-lg font-bold ${
                      isActive ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    Lớp {grade}
                  </span>
                  <span className="text-[11px] font-jp text-[var(--text-secondary)]">
                    {GRADE_LABEL_JP[grade]}
                  </span>
                </div>
                <div className="text-xs text-[var(--text-secondary)] tabular-nums space-y-0.5">
                  <div className="font-medium text-[var(--text-primary)]">
                    {st.deckCount} bộ Excel
                  </div>
                  <div>
                    {st.vocabCount} từ · {st.grammarCount} mục ngữ pháp
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--text-secondary)] pt-1">
          Lưu ý: Tất cả các file Excel đã tải lên trước đó mặc định thuộc <strong className="text-[var(--text-primary)]">Lớp 6</strong>.
          {isAdmin
            ? ' Là Quản trị viên, bạn có thể chuyển từng bộ sang Lớp 7, 8 hoặc 9 ngay bên dưới hoặc tải file Excel mới cho từng lớp.'
            : ' Các lớp chưa có file Excel từ Quản trị viên sẽ tạm để trống.'}
        </p>
      </section>

      {/* Content for selected grade */}
      {gradeDecks.length === 0 ? (
        <section className="rounded-2xl border theme-surface p-10 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Chưa đẩy lên bài học nào cho Lớp {selectedGrade}
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Quản trị viên chưa đăng tải file Excel từ vựng hoặc ngữ pháp nào cho Lớp {selectedGrade}.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {isAdmin ? (
              <button
                type="button"
                onClick={() => onOpenImportForGrade(selectedGrade)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-text)] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Tải file Excel lên Lớp {selectedGrade}
              </button>
            ) : (
              <button
                type="button"
                onClick={onRefreshPublic}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] hover:bg-[var(--accent-soft)] text-sm font-semibold text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Kiểm tra bài mới
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Deck Selector for the active Grade */}
          <section className="rounded-2xl border theme-surface p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[var(--accent)]" />
                <span>Bộ file Excel Lớp {selectedGrade} ({gradeDecks.length})</span>
              </h3>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                Đã thuộc: <strong className="text-[var(--accent)]">{masteredInView}/{gradeVocab.length}</strong> từ
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setSelectedDeckId('all')}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  effectiveDeckId === 'all'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 hover:border-[var(--accent)]/40'
                }`}
              >
                <div className="font-semibold text-sm text-[var(--text-primary)]">
                  Tất cả bài Lớp {selectedGrade}
                </div>
                <div className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
                  {gradeStats[selectedGrade].vocabCount} từ vựng · {gradeStats[selectedGrade].grammarCount} mục ngữ pháp
                </div>
              </button>

              {gradeDecks.map((deck) => {
                const isSelected = effectiveDeckId === deck.id;
                const cleanDesc = stripDeckGrade(deck.description);
                const deckVocabCount = vocab.filter((v) => v.deckId === deck.id).length;
                const deckGrammarCount = grammar.filter((g) => g.deckId === deck.id).length;
                return (
                  <div
                    key={deck.id}
                    className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-subtle)] bg-[var(--surface-muted)]/50 hover:border-[var(--accent)]/40'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedDeckId(deck.id)}
                      className="text-left w-full cursor-pointer"
                    >
                      <div className="font-semibold text-sm text-[var(--text-primary)] line-clamp-1">
                        {deck.title}
                      </div>
                      {cleanDesc && (
                        <div className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-0.5">
                          {cleanDesc}
                        </div>
                      )}
                      <div className="text-xs text-[var(--text-secondary)] mt-1.5 tabular-nums">
                        {deckVocabCount} từ · {deckGrammarCount} mục ngữ pháp
                      </div>
                    </button>

                    {isAdmin && (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/70">
                        <span className="text-[11px] text-[var(--text-secondary)]">Chuyển lớp:</span>
                        <select
                          value={getDeckGrade(deck)}
                          disabled={updatingDeckId === deck.id}
                          onChange={(e) =>
                            void handleDeckGradeChange(deck.id, Number(e.target.value) as ThcsGrade)
                          }
                          aria-label={`Chọn lớp cho bộ ${deck.title}`}
                          className="px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] disabled:opacity-50"
                        >
                          {THCS_GRADES.map((g) => (
                            <option key={g} value={g}>
                              Lớp {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Vocab & Grammar Sub-tabs + Search */}
          <section className="rounded-2xl border theme-surface overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('vocab')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSubTab === 'vocab'
                      ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Từ vựng ({gradeVocab.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('grammar')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    activeSubTab === 'grammar'
                      ? 'bg-[var(--accent)] text-[var(--accent-text)]'
                      : 'bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  Ngữ pháp ({gradeGrammar.length})
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={activeSubTab === 'vocab' ? 'Tìm từ vựng...' : 'Tìm ngữ pháp...'}
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
              </div>
            </div>

            {activeSubTab === 'vocab' ? (
              filteredVocab.length === 0 ? (
                <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
                  Không tìm thấy từ vựng nào phù hợp trong Lớp {selectedGrade}.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)]/60 text-xs font-semibold text-[var(--text-secondary)]">
                        <th className="px-4 py-3 w-10">#</th>
                        <th className="px-4 py-3">Tiếng Nhật</th>
                        <th className="px-4 py-3">Hiragana</th>
                        <th className="px-4 py-3">Romaji</th>
                        <th className="px-4 py-3">Nghĩa / Ghi chú</th>
                        <th className="px-4 py-3 text-right w-32">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                      {filteredVocab.map((item, idx) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[var(--surface-muted)]/40 transition-colors"
                        >
                          <td className="px-4 py-3 text-xs text-[var(--text-secondary)] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3 font-jp font-semibold text-[var(--text-primary)]">
                            {item.kanji || item.hiragana}
                          </td>
                          <td className="px-4 py-3 font-jp text-[var(--text-secondary)]">
                            {item.hiragana || '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                            {item.romaji || '—'}
                          </td>
                          <td className="px-4 py-3 text-[var(--text-primary)]">
                            <div>{item.meaning || '—'}</div>
                            {item.note && (
                              <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                {item.note}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => speakJapanese(item.hiragana || item.kanji)}
                                title="Nghe phát âm"
                                aria-label="Nghe phát âm"
                                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
                              >
                                <Volume2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleFavorite(item.id)}
                                title="Yêu thích"
                                aria-label="Yêu thích"
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  item.isFavorite
                                    ? 'text-amber-500 bg-amber-500/10'
                                    : 'text-[var(--text-secondary)] hover:text-amber-500 hover:bg-amber-500/10'
                                }`}
                              >
                                <Star className={`w-4 h-4 ${item.isFavorite ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleMastered(item.id)}
                                title={item.isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                                aria-label={item.isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                  item.isMastered
                                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                                    : 'text-[var(--text-secondary)] hover:text-emerald-600 hover:bg-emerald-500/10'
                                }`}
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredGrammar.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
                Chưa đẩy lên ngữ pháp cho Lớp {selectedGrade}.
              </div>
            ) : (
              <div className="p-5 space-y-5">
                {filteredGrammar.map((section) => (
                  <article
                    key={section.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)]/35 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-muted)]/70">
                      <div>
                        <h4 className="font-bold text-sm text-[var(--text-primary)]">
                          {section.title}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {section.category || section.sheetName}
                        </p>
                      </div>
                    </div>

                    {section.rows.length > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          {section.headers.length > 0 && (
                            <thead>
                              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface)]/70 text-[var(--text-secondary)]">
                                {section.headers.map((h, i) => (
                                  <th key={i} className="px-3.5 py-2.5 font-semibold whitespace-nowrap">
                                    {h}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                          )}
                          <tbody className="divide-y divide-[var(--border-subtle)]">
                            {section.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-[var(--surface)]/60">
                                {row.map((cell, cIdx) => (
                                  <td
                                    key={cIdx}
                                    className="px-3.5 py-2.5 font-jp text-[var(--text-primary)] whitespace-pre-wrap"
                                  >
                                    {cell || '—'}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {section.notes.length > 0 && (
                      <ul className="px-4 py-3 space-y-1 text-xs text-[var(--text-secondary)] border-t border-[var(--border-subtle)] list-disc list-inside">
                        {section.notes.map((note, idx) => (
                          <li key={idx}>{note}</li>
                        ))}
                      </ul>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

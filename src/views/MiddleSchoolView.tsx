import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  MessageSquare,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { ThcsGrade } from '../types';
import { THCS_GRADE_META, THCS_LESSONS, ThcsLesson } from '../data/middleSchoolData';
import { speakJapanese } from '../lib/tts';

interface MiddleSchoolViewProps {
  completedLessonIds: string[];
  onCompleteLesson: (lessonId: string, title: string) => void;
  onRecordMistake: (mistake: {
    source: 'practice';
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
    explanation: string;
  }) => void;
}

const GRADES: ThcsGrade[] = [6, 7, 8, 9];

export function MiddleSchoolView({
  completedLessonIds,
  onCompleteLesson,
  onRecordMistake,
}: MiddleSchoolViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<ThcsGrade>(6);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(THCS_LESSONS[0].id);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  const gradeLessons = useMemo(
    () => THCS_LESSONS.filter((l) => l.grade === selectedGrade),
    [selectedGrade]
  );

  const activeLesson: ThcsLesson = useMemo(() => {
    return gradeLessons.find((l) => l.id === selectedLessonId) ?? gradeLessons[0];
  }, [gradeLessons, selectedLessonId]);

  const handleSelectGrade = (grade: ThcsGrade) => {
    setSelectedGrade(grade);
    const first = THCS_LESSONS.find((l) => l.grade === grade);
    if (first) setSelectedLessonId(first.id);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const handleSelectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const handleSubmitQuiz = () => {
    if (quizSubmitted) return;
    setQuizSubmitted(true);
    let correct = 0;
    activeLesson.quiz.forEach((q, idx) => {
      const picked = quizAnswers[idx];
      if (picked === q.correctIndex) {
        correct++;
      } else {
        onRecordMistake({
          source: 'practice',
          prompt: `[Lớp ${activeLesson.grade} - Bài ${activeLesson.lessonNo}] ${q.question}`,
          userAnswer: picked !== undefined ? q.options[picked] : '(Chưa chọn)',
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanation,
        });
      }
    });
    if (correct === activeLesson.quiz.length) {
      onCompleteLesson(
        activeLesson.id,
        `Hoàn thành Lớp ${activeLesson.grade} – Bài ${activeLesson.lessonNo}: ${activeLesson.title}`
      );
    }
  };

  const resetQuiz = () => {
    setQuizAnswers({});
    setQuizSubmitted(false);
  };

  const isCompleted = completedLessonIds.includes(activeLesson.id);
  const gradeDoneCount = gradeLessons.filter((l) => completedLessonIds.includes(l.id)).length;

  return (
    <div className="space-y-6">
      {/* Header & Grade Switcher */}
      <section className="rounded-2xl border theme-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Tiếng Nhật cấp 2 (THCS) · 中学校
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Lộ trình tham khảo chia riêng theo từng lớp 6, 7, 8 và 9 — gồm từ vựng, ngữ pháp, hội thoại và kiểm tra nhanh.
            </p>
          </div>
          <div className="text-xs text-[var(--text-secondary)] tabular-nums shrink-0">
            Tiến độ Lớp {selectedGrade}:{' '}
            <span className="font-semibold theme-accent-text">
              {gradeDoneCount}/{gradeLessons.length} bài
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {GRADES.map((grade) => {
            const meta = THCS_GRADE_META[grade];
            const lessons = THCS_LESSONS.filter((l) => l.grade === grade);
            const done = lessons.filter((l) => completedLessonIds.includes(l.id)).length;
            const active = selectedGrade === grade;
            return (
              <button
                key={grade}
                type="button"
                onClick={() => handleSelectGrade(grade)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] theme-accent-soft shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--canvas)] hover:bg-[var(--surface-muted)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-display font-bold text-base text-[var(--text-primary)]">
                    {meta.label}
                  </span>
                  <span className="font-mono-num text-xs text-[var(--text-secondary)]">
                    {done}/{lessons.length}
                  </span>
                </div>
                <div className="text-[11px] font-medium theme-accent-text mb-1">
                  {meta.levelHint}
                </div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                  {meta.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Lesson List + Lesson Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 rounded-2xl border theme-surface p-4 space-y-2">
          <div className="px-2 pb-1 text-xs font-semibold text-[var(--text-secondary)]">
            Danh sách bài học {THCS_GRADE_META[selectedGrade].label}
          </div>
          {gradeLessons.map((lesson) => {
            const active = lesson.id === activeLesson.id;
            const done = completedLessonIds.includes(lesson.id);
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => handleSelectLesson(lesson.id)}
                className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[var(--accent)] theme-btn-primary'
                    : 'border-[var(--border-subtle)] bg-[var(--canvas)] hover:bg-[var(--surface-muted)] text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold opacity-90">
                    Bài {lesson.lessonNo}
                  </span>
                  {done && (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`}
                    />
                  )}
                </div>
                <div className="font-semibold text-sm mt-1 leading-snug">
                  {lesson.title}
                </div>
                <div className={`font-jp text-xs mt-0.5 ${active ? 'opacity-85' : 'text-[var(--text-secondary)]'}`}>
                  {lesson.jpTitle}
                </div>
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-8 space-y-5">
          {/* Lesson Hero */}
          <article className="rounded-2xl border theme-surface p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold theme-accent-text mb-1">
                  Lớp {activeLesson.grade} · Bài {activeLesson.lessonNo} ·{' '}
                  <span className="font-jp">{activeLesson.jpTitle}</span>
                </div>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                  {activeLesson.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] mt-1">
                  {activeLesson.objective}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onCompleteLesson(
                    activeLesson.id,
                    `Hoàn thành Lớp ${activeLesson.grade} – Bài ${activeLesson.lessonNo}: ${activeLesson.title}`
                  )
                }
                disabled={isCompleted}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                  isCompleted
                    ? 'bg-emerald-600 text-white cursor-default'
                    : 'border border-[var(--border-subtle)] bg-[var(--canvas)] hover:bg-[var(--accent-soft)] text-[var(--text-primary)]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {isCompleted ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành (+15 XP)'}
              </button>
            </div>
          </article>

          {/* Vocab */}
          <section className="rounded-2xl border theme-surface overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center gap-2">
              <BookOpen className="w-4 h-4 theme-accent-text" />
              <h4 className="font-display font-bold text-base text-[var(--text-primary)]">
                Từ vựng trọng tâm ({activeLesson.vocab.length})
              </h4>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[var(--surface-muted)] text-xs font-semibold text-[var(--text-secondary)]">
                  <tr>
                    <th className="py-2.5 px-5">Tiếng Nhật</th>
                    <th className="py-2.5 px-4">Romaji</th>
                    <th className="py-2.5 px-4">Nghĩa tiếng Việt</th>
                    <th className="py-2.5 px-4 text-right">Nghe</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {activeLesson.vocab.map((v, i) => (
                    <tr key={i} className="hover:bg-[var(--surface-muted)]/60">
                      <td className="py-3 px-5">
                        <div className="font-jp font-semibold text-[var(--text-primary)]">{v.jp}</div>
                        {v.jp !== v.reading && (
                          <div className="font-jp text-xs text-[var(--text-secondary)]">{v.reading}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-num text-xs text-[var(--text-secondary)]">
                        {v.romaji}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-primary)]">{v.vi}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => speakJapanese(v.reading || v.jp)}
                          aria-label={`Phát âm ${v.jp}`}
                          className="p-2 rounded-lg text-[var(--accent-secondary)] hover:bg-[var(--accent-soft)] cursor-pointer"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Grammar */}
          <section className="rounded-2xl border theme-surface p-6 space-y-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 theme-accent-text" />
              <h4 className="font-display font-bold text-base text-[var(--text-primary)]">
                Ngữ pháp & Mẫu câu
              </h4>
            </div>
            <div className="space-y-4">
              {activeLesson.grammar.map((g, i) => (
                <div
                  key={i}
                  className="p-4 rounded-xl bg-[var(--canvas)] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="font-jp font-bold text-base theme-accent-text">
                    {g.pattern}
                  </div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {g.meaning}
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {g.explanation}
                  </p>
                  <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                    <div>
                      <div className="font-jp font-medium text-sm text-[var(--text-primary)]">
                        {g.exampleJp}
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">
                        {g.exampleVi}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakJapanese(g.exampleJp)}
                      aria-label="Nghe ví dụ"
                      className="p-2 rounded-lg bg-[var(--surface)] text-[var(--accent-secondary)] hover:bg-[var(--accent-soft)] shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Dialogue */}
          <section className="rounded-2xl border theme-surface p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 theme-accent-text" />
              <h4 className="font-display font-bold text-base text-[var(--text-primary)]">
                Hội thoại ngắn
              </h4>
            </div>
            <div className="space-y-2.5">
              {activeLesson.dialogue.map((line, i) => (
                <div
                  key={i}
                  className="p-3.5 rounded-xl bg-[var(--surface-muted)] flex items-start justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-semibold theme-accent-text">
                      {line.speaker}
                    </div>
                    <div className="font-jp font-semibold text-sm text-[var(--text-primary)]">
                      {line.jp}
                    </div>
                    <div className="font-jp text-xs text-[var(--text-secondary)]">
                      {line.reading}
                    </div>
                    <div className="text-xs text-[var(--text-primary)] pt-0.5">
                      {line.vi}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakJapanese(line.reading || line.jp)}
                    aria-label="Nghe câu thoại"
                    className="p-2 rounded-lg bg-[var(--surface)] text-[var(--accent-secondary)] hover:bg-[var(--accent-soft)] shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Quiz */}
          <section className="rounded-2xl border theme-surface p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-display font-bold text-base text-[var(--text-primary)]">
                Kiểm tra nhanh Bài {activeLesson.lessonNo}
              </h4>
              {quizSubmitted && (
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-1 text-xs font-semibold theme-accent-text hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Làm lại
                </button>
              )}
            </div>

            <div className="space-y-4">
              {activeLesson.quiz.map((q, qIdx) => {
                const picked = quizAnswers[qIdx];
                return (
                  <div key={qIdx} className="space-y-2.5">
                    <div className="text-sm font-semibold text-[var(--text-primary)] font-jp">
                      {qIdx + 1}. {q.question}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = picked === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let cls =
                          'border-[var(--border-subtle)] bg-[var(--canvas)] hover:border-[var(--accent)] text-[var(--text-primary)]';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-900 dark:text-emerald-200';
                          } else if (isPicked) {
                            cls = 'border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-900 dark:text-rose-200';
                          } else {
                            cls = 'border-[var(--border-subtle)] opacity-55 text-[var(--text-secondary)]';
                          }
                        } else if (isPicked) {
                          cls = 'border-[var(--accent)] theme-accent-soft font-semibold';
                        }
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={quizSubmitted}
                            onClick={() =>
                              setQuizAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                            }
                            className={`p-3 rounded-xl border text-left text-sm font-jp flex items-center justify-between gap-2 transition-colors cursor-pointer ${cls}`}
                          >
                            <span>{opt}</span>
                            {quizSubmitted && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            )}
                            {quizSubmitted && isPicked && !isCorrect && (
                              <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-[var(--text-secondary)] pl-1">
                        Giải thích: {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {!quizSubmitted && (
              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  className="px-5 py-2.5 rounded-xl theme-btn-primary text-sm font-semibold cursor-pointer"
                >
                  Chấm điểm
                </button>
              </div>
            )}
          </section>

          <p className="text-xs text-[var(--text-secondary)] text-center">
            Nội dung là bài học tham khảo tiếng Nhật THCS (Lớp 6–9); phát âm sử dụng Web Speech TTS của trình duyệt.
          </p>
        </div>
      </div>
    </div>
  );
}

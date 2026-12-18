import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { IDEA_CATEGORIES, IDEA_STATUSES } from '../data/sampleData';

export default function IdeaModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  defaultCategory,
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(IDEA_CATEGORIES[0]);
  const [status, setStatus] = useState(IDEA_STATUSES[0]);
  const [targetJournal, setTargetJournal] = useState('');
  const [visibility, setVisibility] = useState('private');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setCategory(initialData.category || IDEA_CATEGORIES[0]);
      setStatus(initialData.status || IDEA_STATUSES[0]);
      setTargetJournal(initialData.targetJournal || '');
      setVisibility(initialData.visibility || 'private');
      setContent(initialData.content || '');
    } else {
      setTitle('');
      setCategory(defaultCategory || IDEA_CATEGORIES[0]);
      setStatus(IDEA_STATUSES[0]);
      setTargetJournal('');
      setVisibility('private');
      setContent('');
    }
  }, [initialData, defaultCategory, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const today = new Date().toISOString().slice(0, 10);

    onSave({
      id: initialData?.id || `idea-${Date.now()}`,
      title: title.trim(),
      category,
      status,
      targetJournal: targetJournal.trim(),
      visibility,
      updatedAt: today,
      content: content.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
            {initialData ? '논문·초고 수정' : '새 논문·초고 작성'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              제목 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 생성형 AI 활용 과정 중심 글쓰기 수업 효과성 분석"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                카테고리
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              >
                {IDEA_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                작성·투고 상태
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              >
                {IDEA_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                목표 학술지 / 발표처
              </label>
              <input
                type="text"
                value={targetJournal}
                onChange={(e) => setTargetJournal(e.target.value)}
                placeholder="예: 한국교육공학연구"
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                공개 범위
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              >
                <option value="private">연구실 비공개 (연구원·관리자만)</option>
                <option value="public">전체 공개 (방문자 열람 가능)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              본문 / 초고 내용 <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={6}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="논문 초록, 강의 아이디어, 연구 메모 등을 자유롭게 작성하세요."
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm leading-relaxed outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8D3C8] px-4 py-2 text-sm font-medium text-[#4B5563] transition hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#162C49]"
            >
              {initialData ? '수정 완료' : '초고 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

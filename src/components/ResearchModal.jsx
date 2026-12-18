import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function ResearchModal({ isOpen, onClose, onSave, initialData }) {
  const [title, setTitle] = useState('');
  const [source, setSource] = useState('');
  const [summary, setSummary] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('논문 보기');
  const [visibility, setVisibility] = useState('public');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setSource(initialData.source || '');
      setSummary(initialData.summary || '');
      setTagsText((initialData.tags || []).join(', '));
      setLinkUrl(initialData.linkUrl || '');
      setLinkLabel(initialData.linkLabel || '논문 보기');
      setVisibility(initialData.visibility || 'public');
    } else {
      setTitle('');
      setSource('');
      setSummary('');
      setTagsText('');
      setLinkUrl('');
      setLinkLabel('논문 보기');
      setVisibility('public');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;

    const parsedTags = tagsText
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);

    onSave({
      id: initialData?.id || `res-${Date.now()}`,
      title: title.trim(),
      source: source.trim() || '개인 연구 아카이브',
      summary: summary.trim(),
      tags: parsedTags.length > 0 ? parsedTags : ['연구자료'],
      linkUrl: linkUrl.trim(),
      linkLabel: linkLabel.trim() || '자료 링크',
      visibility,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
            {initialData ? '연구 자료 수정' : '새 연구 자료 추가'}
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
              자료 제목 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 생성형 AI 기반 교수설계 연구"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                출처 / 연도
              </label>
              <input
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="예: 교육공학연구 · 2026"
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
                <option value="public">전체 공개 (방문자 열람 가능)</option>
                <option value="private">연구실 비공개 (연구원·관리자만)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              핵심 요약 <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="연구의 주요 내용이나 시사점을 간단히 적어주세요."
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              태그 (쉼표로 구분)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="예: AI교육, 교수설계, 형성평가"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                외부 링크 (논문 / Google Drive)
              </label>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                버튼 이름
              </label>
              <input
                type="text"
                value={linkLabel}
                onChange={(e) => setLinkLabel(e.target.value)}
                placeholder="논문 보기"
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              />
            </div>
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
              {initialData ? '수정 완료' : '자료 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

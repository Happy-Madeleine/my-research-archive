import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function MeetingModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  topics = [],
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [attendees, setAttendees] = useState('');
  const [summary, setSummary] = useState('');
  const [actionItemsText, setActionItemsText] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setDate(initialData.date || '');
      setTopicTitle(initialData.topicTitle || '');
      setAttendees(initialData.attendees || '');
      setSummary(initialData.summary || '');
      setActionItemsText(initialData.actionItemsText || '');
    } else {
      setTitle('');
      setDate(new Date().toISOString().slice(0, 10));
      setTopicTitle(topics[0]?.title || '연구실 전체');
      setAttendees('');
      setSummary('');
      setActionItemsText('');
    }
  }, [initialData, topics, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !summary.trim()) return;
    onSave({
      title: title.trim(),
      date: date || new Date().toISOString().slice(0, 10),
      topicTitle: topicTitle.trim() || '연구실 전체',
      attendees: attendees.trim(),
      summary: summary.trim(),
      actionItemsText: actionItemsText.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
            {initialData ? '미팅 기록 수정' : '새 미팅 기록 작성'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              회의 제목 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 12월 3주차 연구실 정기 세미나"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                회의 날짜
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                관련 연구 주제
              </label>
              <select
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              >
                <option value="연구실 전체">연구실 전체</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.title}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              참석자
            </label>
            <input
              type="text"
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder="예: 김은경 교수, 박지훈 연구원, 이서연 연구원"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              논의 내용 요약 <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="핵심 논의 사항, 데이터 검토 결과, 의사결정 내용을 기록하세요."
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-[#1E3A5F]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              후속 조치 메모 (Action Items)
            </label>
            <textarea
              rows={3}
              value={actionItemsText}
              onChange={(e) => setActionItemsText(e.target.value)}
              placeholder="예: - 박지훈: 인터뷰 코딩 결과 정리 (12/24까지)"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-[#1E3A5F]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8D3C8] px-4 py-2 text-sm font-medium text-[#4B5563] hover:bg-slate-50"
            >
              취소
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#162C49]"
            >
              {initialData ? '수정 완료' : '미팅 기록 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

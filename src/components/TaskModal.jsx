import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { TASK_STATUSES, TASK_PRIORITIES } from '../data/sampleData';

export default function TaskModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  topics = [],
}) {
  const [title, setTitle] = useState('');
  const [topicTitle, setTopicTitle] = useState('');
  const [assignee, setAssignee] = useState('');
  const [status, setStatus] = useState('할 일');
  const [priority, setPriority] = useState('보통');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setTopicTitle(initialData.topicTitle || '');
      setAssignee(initialData.assignee || '');
      setStatus(initialData.status || '할 일');
      setPriority(initialData.priority || '보통');
      setDueDate(initialData.dueDate || '');
    } else {
      setTitle('');
      setTopicTitle(topics[0]?.title || '');
      setAssignee('');
      setStatus('할 일');
      setPriority('보통');
      setDueDate('');
    }
  }, [initialData, topics, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      topicTitle: topicTitle.trim() || '공통 업무',
      assignee: assignee.trim() || '미지정',
      status,
      priority,
      dueDate: dueDate.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
            {initialData ? '업무 수정' : '새 연구원 업무 등록'}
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
              업무 내용 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 설문 데이터 코딩 및 신뢰도 검증"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              연결된 연구 주제
            </label>
            <select
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
            >
              <option value="공통 업무">공통 업무</option>
              {topics.map((t) => (
                <option key={t.id} value={t.title}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                담당 연구원
              </label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder="예: 박지훈 연구원"
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                마감 예정일
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                상태
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              >
                {TASK_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                우선순위
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              >
                {TASK_PRIORITIES.map((pr) => (
                  <option key={pr} value={pr}>
                    {pr}
                  </option>
                ))}
              </select>
            </div>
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
              {initialData ? '수정 완료' : '업무 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

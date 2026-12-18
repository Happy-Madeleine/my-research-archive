import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { TOPIC_STATUSES } from '../data/sampleData';

export default function TopicModal({ isOpen, onClose, onSave, initialData }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('진행중');
  const [progress, setProgress] = useState(30);
  const [lead, setLead] = useState('');
  const [visibility, setVisibility] = useState('private');

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '');
      setDescription(initialData.description || '');
      setStatus(initialData.status || '진행중');
      setProgress(
        typeof initialData.progress === 'number' ? initialData.progress : 0
      );
      setLead(initialData.lead || '');
      setVisibility(initialData.visibility || 'private');
    } else {
      setTitle('');
      setDescription('');
      setStatus('진행중');
      setProgress(20);
      setLead('');
      setVisibility('private');
    }
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim(),
      status,
      progress: Number(progress),
      lead: lead.trim() || '연구실 공동',
      visibility,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
            {initialData ? '연구 주제 수정' : '새 연구 주제 등록'}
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
              연구 주제명 <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="예: 생성형 AI 기반 대학 글쓰기 교수모형 개발"
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              연구 개요 및 목표
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="연구 배경, 핵심 방법론, 기대 성과를 간략히 정리하세요."
              className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                진행 상태
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              >
                {TOPIC_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-[#374151]">
                책임 연구자
              </label>
              <input
                type="text"
                value={lead}
                onChange={(e) => setLead(e.target.value)}
                placeholder="예: 김은경 교수"
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-sm font-medium text-[#374151]">
              <span>진척률</span>
              <span className="font-semibold text-[#1E3A5F]">{progress}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-[#1E3A5F]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              공개 범위
            </label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value)}
              className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
            >
              <option value="private">연구실 비공개 (연구원·관리자만)</option>
              <option value="public">전체 공개 (방문자 열람 가능)</option>
            </select>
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
              {initialData ? '수정 완료' : '주제 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

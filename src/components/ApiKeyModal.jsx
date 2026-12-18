import { useState, useEffect } from 'react';
import { X, KeyRound, Eye, EyeOff, Trash2, CheckCircle2, AlertCircle, ExternalLink } from 'lucide-react';

export const GEMINI_KEY_STORAGE = 'gemini_api_key';

export default function ApiKeyModal({ isOpen, onClose, onKeyChange }) {
  const [inputKey, setInputKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [savedKey, setSavedKey] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (isOpen) {
      const current = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
      setSavedKey(current);
      setInputKey(current);
      setShowKey(false);
      setFeedback('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = (e) => {
    e.preventDefault();
    const trimmed = inputKey.trim();
    if (!trimmed) {
      setFeedback('API 키를 입력한 뒤 저장 버튼을 눌러주세요.');
      return;
    }
    localStorage.setItem(GEMINI_KEY_STORAGE, trimmed);
    setSavedKey(trimmed);
    setFeedback('API 키가 현재 브라우저에 안전하게 저장되었습니다.');
    if (onKeyChange) onKeyChange(trimmed);
  };

  const handleDelete = () => {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
    setSavedKey('');
    setInputKey('');
    setFeedback('저장된 API 키가 브라우저에서 삭제되었습니다.');
    if (onKeyChange) onKeyChange('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-[#EFECE6] pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-[#1E3A5F]" />
            <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
              AI 설정 (Gemini API 키)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 flex items-center justify-between rounded-xl bg-[#FAF9F6] px-4 py-3">
          <span className="text-xs font-medium text-[#4B5563]">현재 연결 상태</span>
          {savedKey ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              API 키 연결됨
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              <AlertCircle className="h-3.5 w-3.5" />
              API 키 필요
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#374151]">
              Gemini API 키 입력
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                value={inputKey}
                onChange={(e) => setInputKey(e.target.value)}
                placeholder="AIza... 로 시작하는 API 키를 붙여넣으세요"
                className="w-full rounded-xl border border-[#D8D3C8] py-2.5 pr-11 pl-3.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600"
                title={showKey ? '숨기기' : '보기'}
                aria-label={showKey ? 'API 키 숨기기' : 'API 키 보기'}
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              입력하신 키는 서버나 GitHub에 저장되지 않고, 오직 현재 사용 중인 브라우저(localStorage)에만 보관됩니다.
            </p>
          </div>

          {feedback && (
            <div className="rounded-xl border border-[#D4DCE6] bg-[#F4F7FA] px-3.5 py-2.5 text-xs font-medium text-[#1E3A5F]">
              {feedback}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleDelete}
              disabled={!savedKey}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>키 삭제</span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#D8D3C8] px-4 py-2 text-sm font-medium text-[#4B5563] hover:bg-slate-50"
              >
                닫기
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#1E3A5F] px-5 py-2 text-sm font-medium text-white hover:bg-[#162C49]"
              >
                저장
              </button>
            </div>
          </div>
        </form>

        {/* Google AI Studio 발급 3단계 안내 */}
        <div className="mt-6 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold text-[#1E242B]">
              무료 Gemini API 키 발급받는 3단계
            </h3>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E3A5F] hover:underline"
            >
              <span>Google AI Studio 열기</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <ol className="list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[#4B5563]">
            <li>위 링크(Google AI Studio)에 접속해 구글 계정으로 로그인합니다.</li>
            <li>오른쪽 위의 <strong>[API 키 만들기(Create API key)]</strong> 버튼을 누릅니다.</li>
            <li>생성된 키(<code>AIza...</code>)를 복사해 위 입력창에 붙여넣고 <strong>[저장]</strong>을 누릅니다.</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

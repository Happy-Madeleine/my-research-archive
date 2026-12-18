import { useState } from 'react';
import {
  Sparkles,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Save,
  KeyRound,
} from 'lucide-react';
import { GEMINI_KEY_STORAGE } from './ApiKeyModal';

const CONTENT_TYPES = [
  { label: '콘텐츠 아이디어 5선', category: '연구 노트' },
  { label: '칼럼/블로그 초고', category: '칼럼' },
  { label: '강의안 개요', category: '강의안' },
  { label: 'SNS/뉴스레터 요약', category: '발표 자료' },
];

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent';

export default function AiIdeaGenerator({
  researchItems,
  hasApiKey,
  onOpenApiKeyModal,
  onSaveToFirestore,
}) {
  const [selectedResearchId, setSelectedResearchId] = useState('');
  const [topicPrompt, setTopicPrompt] = useState('');
  const [contentType, setContentType] = useState(CONTENT_TYPES[0].label);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 생성된 결과 미리보기 & 수정 상태
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftVisibility, setDraftVisibility] = useState('private');
  const [hasDraft, setHasDraft] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState('');

  const handleGenerate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSaveSuccessMsg('');

    const apiKey = localStorage.getItem(GEMINI_KEY_STORAGE) || '';
    if (!apiKey.trim()) {
      setErrorMsg(
        'Gemini API 키가 아직 등록되지 않았습니다. 오른쪽 위 [AI 설정(Gemini API 키)]에서 무료 키를 먼저 저장해 주세요.'
      );
      return;
    }

    const selectedResearch = researchItems.find(
      (r) => r.id === selectedResearchId
    );
    if (!topicPrompt.trim() && !selectedResearch) {
      setErrorMsg(
        '참고할 연구 자료를 선택하거나, 작성하고 싶은 주제·요청사항을 입력해 주세요.'
      );
      return;
    }

    setIsGenerating(true);

    const referenceBlock = selectedResearch
      ? `[참고할 내 연구 자료]
- 제목: ${selectedResearch.title}
- 출처: ${selectedResearch.source || '미상'}
- 요약: ${selectedResearch.summary}
- 태그: ${(selectedResearch.tags || []).join(', ')}`
      : '[참고할 내 연구 자료]: 별도 지정 없음';

    const prompt = `당신은 대학 교육학과 교수의 연구 및 글쓰기를 돕는 전문 AI 보조 작가입니다.
차분하고 설득력 있는 아카데믹 모던 어조의 한국어로 아래 요청에 맞는 콘텐츠를 작성해 주세요.

[콘텐츠 유형]: ${contentType}
${referenceBlock}
[교수님의 요청사항]: ${topicPrompt.trim() || '선택한 연구 자료를 바탕으로 교육 현장이나 대중에게 유익한 콘텐츠를 작성해 주세요.'}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "title": "독자의 관심을 끄는 깔끔한 한국어 제목",
  "content": "바로 활용할 수 있도록 구조화된 본문 (단락 구분과 글머리 기호 활용)"
}`;

    try {
      const response = await fetch(
        `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.5,
            },
          }),
        }
      );

      if (!response.ok) {
        if (response.status === 400 || response.status === 403) {
          setErrorMsg(
            'API 키가 올바르지 않거나 권한이 없습니다. [AI 설정(Gemini API 키)]에서 키를 다시 확인해 주세요.'
          );
          return;
        }
        if (response.status === 429) {
          setErrorMsg(
            '무료 사용량 한도(분당 요청 횟수)를 잠시 초과했습니다. 1분 정도 뒤에 다시 시도해 주세요.'
          );
          return;
        }
        setErrorMsg(
          `AI 응답을 받아오지 못했습니다 (오류 코드: ${response.status}). 잠시 후 다시 시도해 주세요.`
        );
        return;
      }

      const data = await response.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      if (!rawText) {
        setErrorMsg('AI가 빈 응답을 반환했습니다. 요청 내용을 조금 더 구체적으로 적어 다시 시도해 주세요.');
        return;
      }

      const parsed = JSON.parse(rawText);
      setDraftTitle(parsed.title || `${contentType} 초고`);
      setDraftContent(parsed.content || rawText);
      setHasDraft(true);
    } catch (err) {
      console.error('Gemini direct fetch error:', err);
      setErrorMsg(
        '네트워크 연결을 확인해 주세요. 인터넷 연결이 불안정하거나 AI 서버에 일시적인 장애가 발생했습니다.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleOneClickSave = async () => {
    if (!draftTitle.trim() || !draftContent.trim() || isSaving) return;
    setIsSaving(true);
    setErrorMsg('');
    try {
      const matchedType = CONTENT_TYPES.find((t) => t.label === contentType);
      await onSaveToFirestore({
        title: draftTitle.trim(),
        category: matchedType ? matchedType.category : '연구 노트',
        status: '초고 완료',
        targetJournal: `AI 생성 (${contentType})`,
        visibility: draftVisibility,
        updatedAt: new Date().toISOString().slice(0, 10),
        content: draftContent.trim(),
      });
      setSaveSuccessMsg(
        'Firestore에 저장되었습니다! 아래 목록 최상단에서 바로 확인하실 수 있습니다.'
      );
      setHasDraft(false);
      setDraftTitle('');
      setDraftContent('');
    } catch (err) {
      console.error('Save AI draft error:', err);
      setErrorMsg('Firestore 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#C7D4E5] bg-white p-6 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE6] pb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-serif-kr text-base font-bold text-[#1E242B]">
              ✨ AI로 초고·아이디어 만들기
            </h3>
            <p className="text-xs text-[#64748B]">
              gemini-3.5-flash-lite 모델로 내 연구 자료 기반 강의안·칼럼·아이디어를 즉시 생성합니다.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenApiKeyModal}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
            hasApiKey
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
          }`}
        >
          <KeyRound className="h-3.5 w-3.5" />
          <span>{hasApiKey ? 'API 키 연결됨' : 'API 키 필요 (설정하기)'}</span>
        </button>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
              참고할 내 연구 자료 선택 (선택 사항)
            </label>
            <select
              value={selectedResearchId}
              onChange={(e) => setSelectedResearchId(e.target.value)}
              className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
            >
              <option value="">선택 안 함 (직접 입력한 주제로 작성)</option>
              {researchItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
              콘텐츠 유형 선택
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CONTENT_TYPES.map((type) => (
                <button
                  key={type.label}
                  type="button"
                  onClick={() => setContentType(type.label)}
                  className={`rounded-xl px-3 py-2 text-xs font-medium transition ${
                    contentType === type.label
                      ? 'bg-[#1E3A5F] text-white'
                      : 'border border-[#E5E2DC] bg-[#FAF9F6] text-[#4B5563] hover:border-[#1E3A5F]/40'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
            주제 또는 요청사항
          </label>
          <textarea
            rows={2}
            value={topicPrompt}
            onChange={(e) => setTopicPrompt(e.target.value)}
            placeholder="예: 초등 디지털 리터러시 연구를 바탕으로 학부모 대상 칼럼 초고를 써줘"
            className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
          />
        </div>

        {errorMsg && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {saveSuccessMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>AI가 초고를 작성하고 있어요...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>AI 생성하기</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* 생성된 결과 미리보기 & 원클릭 저장 */}
      {hasDraft && (
        <div className="mt-6 space-y-4 rounded-2xl border border-[#D4DCE6] bg-[#F8FAFC] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#1E3A5F]">
              생성된 결과 미리보기 (저장 전 자유롭게 수정할 수 있습니다)
            </span>
            <select
              value={draftVisibility}
              onChange={(e) => setDraftVisibility(e.target.value)}
              className="rounded-lg border border-[#D8D3C8] bg-white px-2.5 py-1 text-xs outline-none"
            >
              <option value="private">연구실 비공개로 저장</option>
              <option value="public">전체 공개로 저장</option>
            </select>
          </div>

          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm font-bold text-[#1E242B] outline-none focus:border-[#1E3A5F]"
          />

          <textarea
            rows={8}
            value={draftContent}
            onChange={(e) => setDraftContent(e.target.value)}
            className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#374151] outline-none focus:border-[#1E3A5F]"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setHasDraft(false)}
              className="rounded-xl border border-[#D8D3C8] bg-white px-4 py-2 text-xs font-medium text-[#4B5563] hover:bg-slate-50"
            >
              닫기
            </button>
            <button
              type="button"
              onClick={handleOneClickSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {isSaving
                  ? '저장 중...'
                  : '이 내용 그대로 Firestore에 저장하기'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

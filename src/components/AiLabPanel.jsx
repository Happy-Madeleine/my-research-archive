import { useState } from 'react';
import {
  Sparkles,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Trash2,
} from 'lucide-react';
import { auth } from '../firebase';

export default function AiLabPanel({
  topics,
  tasks,
  meetings,
  researchItems,
  papers,
  aiReports,
  isAdmin,
  onAddTaskFromAi,
  onSaveAiReport,
  onDeleteAiReport,
}) {
  const [selectedScope, setSelectedScope] = useState('연구실 전체');
  const [customQuestion, setCustomQuestion] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [latestResult, setLatestResult] = useState(null);
  const [addedIndices, setAddedIndices] = useState({});

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setErrorMsg('AI 분석을 실행하려면 먼저 Google 계정으로 로그인해 주세요.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg('');
    setAddedIndices({});

    try {
      const idToken = await auth.currentUser.getIdToken();

      const filteredTopics =
        selectedScope === '연구실 전체'
          ? topics
          : topics.filter((t) => t.title === selectedScope);
      const filteredTasks =
        selectedScope === '연구실 전체'
          ? tasks
          : tasks.filter((t) => t.topicTitle === selectedScope);
      const filteredMeetings =
        selectedScope === '연구실 전체'
          ? meetings
          : meetings.filter((m) => m.topicTitle === selectedScope);

      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          scopeLabel: selectedScope,
          topics: filteredTopics.slice(0, 15),
          tasks: filteredTasks.slice(0, 25),
          meetings: filteredMeetings.slice(0, 15),
          researchItems: researchItems.slice(0, 20),
          papers: papers.slice(0, 20),
          customQuestion: customQuestion.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data.error || 'AI 분석 요청에 실패했습니다.');
        return;
      }

      setLatestResult(data);
      if (onSaveAiReport) {
        await onSaveAiReport({
          scopeLabel: selectedScope,
          customQuestion: customQuestion.trim(),
          overview: data.overview || '',
          progressAssessment: data.progressAssessment || '',
          bottlenecks: data.bottlenecks || [],
          nextActions: data.nextActions || [],
          analyzedBy: data.analyzedBy || auth.currentUser.email,
        });
      }
    } catch (error) {
      console.error('AI analyze error:', error);
      setErrorMsg(
        'AI 서버와 통신할 수 없습니다. 로컬 개발 환경에서는 Vercel 배포 환경 또는 `vercel dev`에서 /api/analyze가 동작합니다.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRegisterTask = async (action, idx) => {
    await onAddTaskFromAi({
      title: action.title,
      topicTitle: selectedScope === '연구실 전체' ? '공통 업무' : selectedScope,
      assignee: action.assignee || '미지정',
      status: '할 일',
      priority: ['높음', '보통', '낮음'].includes(action.priority)
        ? action.priority
        : '보통',
      dueDate: '',
    });
    setAddedIndices((prev) => ({ ...prev, [idx]: true }));
  };

  return (
    <section className="space-y-6">
      {/* AI 분석 요청 카드 */}
      <div className="rounded-2xl border border-[#D4DCE6] bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E3A5F] text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
              AI 연구 현황 분석 &amp; 후속 업무 도출
            </h2>
            <p className="text-xs text-[#64748B]">
              축적된 미팅 기록, 연구 자료, 업무 및 논문 현황을 Gemini AI가 종합 분석합니다.
            </p>
          </div>
        </div>

        <form onSubmit={handleRunAnalysis} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                분석 범위 선택
              </label>
              <select
                value={selectedScope}
                onChange={(e) => setSelectedScope(e.target.value)}
                className="w-full rounded-xl border border-[#D8D3C8] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              >
                <option value="연구실 전체">연구실 전체 통합 분석</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.title}>
                    주제: {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-[#374151]">
                추가 분석 질문 (선택 사항)
              </label>
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder="예: 최근 미팅 기록을 바탕으로 논문 투고 전 우선 처리할 업무를 정리해줘"
                className="w-full rounded-xl border border-[#D8D3C8] px-3.5 py-2.5 text-sm outline-none focus:border-[#1E3A5F]"
              />
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <span className="text-xs text-[#64748B]">
              API 키는 서버(Vercel 환경변수)에서 안전하게 처리되며 브라우저에 노출되지 않습니다.
            </span>
            <button
              type="submit"
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{isAnalyzing ? 'AI 분석 중...' : 'AI 연구 분석 실행'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* 방금 실행한 AI 분석 결과 */}
      {latestResult && (
        <div className="space-y-4 rounded-2xl border border-[#C7D4E5] bg-[#F8FAFC] p-6">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
            <h3 className="font-serif-kr text-base font-bold text-[#1E3A5F]">
              방금 생성된 AI 분석 리포트 ({selectedScope})
            </h3>
            <span className="text-xs text-[#64748B]">
              Firestore에 자동 저장됨
            </span>
          </div>

          <div className="space-y-3">
            <div>
              <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-[#475569]">
                연구 진행 요약
              </h4>
              <p className="text-sm leading-relaxed text-[#1E242B]">
                {latestResult.overview}
              </p>
            </div>

            {latestResult.progressAssessment && (
              <div>
                <h4 className="mb-1 text-xs font-bold uppercase tracking-wider text-[#475569]">
                  진척도 평가
                </h4>
                <p className="text-sm leading-relaxed text-[#334155]">
                  {latestResult.progressAssessment}
                </p>
              </div>
            )}

            {Array.isArray(latestResult.bottlenecks) &&
              latestResult.bottlenecks.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                    주의·병목 지점
                  </h4>
                  <ul className="list-disc space-y-1 pl-5 text-sm text-amber-900">
                    {latestResult.bottlenecks.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

            {Array.isArray(latestResult.nextActions) &&
              latestResult.nextActions.length > 0 && (
                <div className="pt-2">
                  <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[#1E3A5F]">
                    AI 도출 후속 연구 업무 (클릭하여 업무 보드에 바로 등록)
                  </h4>
                  <div className="space-y-2.5">
                    {latestResult.nextActions.map((action, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#DCE4EE] bg-white p-4 sm:flex-row sm:items-center"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-[#1E242B]">
                              {action.title}
                            </span>
                            <span className="rounded-md bg-[#F3F1EC] px-2 py-0.5 text-xs font-medium text-[#374151]">
                              담당: {action.assignee || '미지정'}
                            </span>
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-800">
                              우선순위: {action.priority || '보통'}
                            </span>
                          </div>
                          <p className="text-xs text-[#64748B]">
                            근거: {action.rationale}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={addedIndices[idx]}
                          onClick={() => handleRegisterTask(action, idx)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            addedIndices[idx]
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#1E3A5F] text-white hover:bg-[#162C49]'
                          }`}
                        >
                          {addedIndices[idx] ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>등록됨</span>
                            </>
                          ) : (
                            <>
                              <PlusCircle className="h-3.5 w-3.5" />
                              <span>업무 보드에 등록</span>
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {/* 저장된 AI 분석 기록 */}
      <div className="space-y-3">
        <h3 className="font-serif-kr text-base font-bold text-[#1E242B]">
          누적 AI 분석 리포트 ({aiReports.length})
        </h3>
        {aiReports.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D8D3C8] bg-white/70 p-8 text-center text-sm text-[#64748B]">
            아직 저장된 AI 분석 리포트가 없습니다. 위에서 첫 분석을 실행해 보세요.
          </div>
        ) : (
          <div className="space-y-3">
            {aiReports.map((report) => (
              <article
                key={report.id}
                className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-2xs"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#E8EEF5] px-2.5 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                      {report.scopeLabel || '연구실 전체'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                      <Clock className="h-3.5 w-3.5" />
                      {report.analyzedBy}
                    </span>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeleteAiReport(report.id)}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                      title="리포트 삭제"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mb-2 text-sm leading-relaxed text-[#1E242B]">
                  {report.overview}
                </p>
                {Array.isArray(report.nextActions) &&
                  report.nextActions.length > 0 && (
                    <div className="mt-2 border-t border-[#F1EFEA] pt-2 text-xs text-[#4B5563]">
                      <span className="font-semibold text-[#1E3A5F]">
                        도출된 후속 업무:
                      </span>{' '}
                      {report.nextActions.map((a) => a.title).join(' · ')}
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

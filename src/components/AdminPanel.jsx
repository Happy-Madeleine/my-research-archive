import { useState, useEffect } from 'react';
import {
  ShieldCheck,
  KeyRound,
  Download,
  UserPlus,
  Trash2,
  Database,
  Copy,
  Check,
  Wrench,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../firebase';

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    function isSignedIn() {
      return request.auth != null && request.auth.token.email != null;
    }

    function isAdmin() {
      return isSignedIn() && (
        request.auth.token.email == '${ADMIN_EMAIL}' ||
        (exists(/databases/$(database)/documents/labUsers/$(request.auth.token.email)) &&
         get(/databases/$(database)/documents/labUsers/$(request.auth.token.email)).data.role == 'admin')
      );
    }

    function isResearcher() {
      return isAdmin() || (
        isSignedIn() &&
        exists(/databases/$(database)/documents/labUsers/$(request.auth.token.email))
      );
    }

    // 사용자 권한 목록: 본인 또는 관리자만 읽기 가능, 관리자만 수정 가능
    match /labUsers/{userEmail} {
      allow read: if isAdmin() || (isSignedIn() && request.auth.token.email == userEmail);
      allow write: if isAdmin();
    }

    // 공개/비공개 구분이 있는 컬렉션 (연구 주제, 연구 자료, 논문/초고)
    match /researchTopics/{docId} {
      allow read: if resource.data.visibility == 'public' || isResearcher();
      allow write: if isResearcher();
    }
    match /researchItems/{docId} {
      allow read: if resource.data.visibility == 'public' || isResearcher();
      allow write: if isResearcher();
    }
    match /contentIdeas/{docId} {
      allow read: if resource.data.visibility == 'public' || isResearcher();
      allow write: if isResearcher();
    }

    // 연구실 내부 전용 컬렉션 (업무, 미팅 기록, AI 분석 리포트)
    match /labTasks/{docId} {
      allow read, write: if isResearcher();
    }
    match /meetingLogs/{docId} {
      allow read, write: if isResearcher();
    }
    match /aiReports/{docId} {
      allow read, write: if isResearcher();
    }
  }
}`;

export default function AdminPanel({
  labUsers,
  onSaveLabUser,
  onDeleteLabUser,
  onSeedSampleData,
  isSeeding,
  exportPayload,
}) {
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('researcher');
  const [apiStatus, setApiStatus] = useState({
    checked: false,
    configured: false,
    model: '',
  });
  const [copiedRules, setCopiedRules] = useState(false);

  const checkApiStatus = async () => {
    try {
      const res = await fetch('/api/analyze');
      if (!res.ok) throw new Error('Not reachable');
      const data = await res.json();
      setApiStatus({
        checked: true,
        configured: Boolean(data.configured),
        model: data.model || 'gemini-2.5-flash',
      });
    } catch {
      setApiStatus({ checked: true, configured: false, model: '' });
    }
  };

  useEffect(() => {
    checkApiStatus();
  }, []);

  const handleAddUser = async (e) => {
    e.preventDefault();
    const email = newEmail.trim().toLowerCase();
    if (!email) return;
    await onSaveLabUser({
      email,
      name: newName.trim() || email.split('@')[0],
      role: newRole,
    });
    setNewEmail('');
    setNewName('');
    setNewRole('researcher');
  };

  const handleDownloadBackup = () => {
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRules = async () => {
    await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
    setCopiedRules(true);
    setTimeout(() => setCopiedRules(false), 2000);
  };

  return (
    <section className="space-y-6">
      {/* 1. 사용자별 접근 권한 관리 */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-[#1E3A5F]" />
          <div>
            <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
              사용자별 접근 권한 관리
            </h2>
            <p className="text-xs text-[#64748B]">
              등록된 연구원 이메일만 비공개 연구자료, 미팅 기록, 업무 보드, AI 분석에 접근할 수 있습니다.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddUser}
          className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-[#EFECE6] bg-[#FAF9F6] p-4 sm:grid-cols-4"
        >
          <input
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="연구원 구글 이메일"
            className="rounded-xl border border-[#D8D3C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#1E3A5F]"
          />
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="이름 (예: 박지훈 연구원)"
            className="rounded-xl border border-[#D8D3C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#1E3A5F]"
          />
          <select
            value={newRole}
            onChange={(e) => setNewRole(e.target.value)}
            className="rounded-xl border border-[#D8D3C8] bg-white px-3 py-2 text-sm outline-none focus:border-[#1E3A5F]"
          >
            <option value="researcher">연구원 (미공개 열람·작성)</option>
            <option value="admin">관리자 (모든 권한)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#162C49]"
          >
            <UserPlus className="h-4 w-4" />
            <span>권한 등록</span>
          </button>
        </form>

        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-sm">
            <div>
              <span className="font-semibold text-emerald-950">
                기본 최고 관리자
              </span>
              <span className="ml-2 text-xs text-emerald-800">
                {ADMIN_EMAIL}
              </span>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              admin (고정)
            </span>
          </div>

          {labUsers.map((u) => (
            <div
              key={u.id}
              className="flex items-center justify-between rounded-xl border border-[#EFECE6] px-4 py-2.5 text-sm"
            >
              <div>
                <span className="font-medium text-[#1E242B]">{u.name}</span>
                <span className="ml-2 text-xs text-[#64748B]">{u.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F3F1EC] px-2.5 py-0.5 text-xs font-medium text-[#1E3A5F]">
                  {u.role === 'admin' ? '관리자' : '연구원'}
                </span>
                {u.email !== ADMIN_EMAIL && (
                  <button
                    type="button"
                    onClick={() => onDeleteLabUser(u.id)}
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                    title="권한 삭제"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. API 키 보안 관리 */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-5 w-5 text-[#1E3A5F]" />
            <div>
              <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
                Gemini API 키 보안 상태
              </h2>
              <p className="text-xs text-[#64748B]">
                API 키는 GitHub 코드나 브라우저에 저장하지 않고 Vercel 서버 환경변수에만 보관합니다.
              </p>
            </div>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              apiStatus.configured
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-amber-50 text-amber-800'
            }`}
          >
            {!apiStatus.checked
              ? '확인 중...'
              : apiStatus.configured
                ? `연결됨 (${apiStatus.model})`
                : 'Vercel 환경변수 등록 필요'}
          </span>
        </div>

        <ol className="list-decimal space-y-1.5 rounded-xl bg-[#FAF9F6] p-4 pl-8 text-xs leading-relaxed text-[#4B5563]">
          <li>
            Google AI Studio (<code>aistudio.google.com</code>)에서 Gemini API 키를 발급받습니다.
          </li>
          <li>
            Vercel 대시보드 → <strong>my-research-archive</strong> 프로젝트 →{' '}
            <strong>Settings &gt; Environment Variables</strong>로 이동합니다.
          </li>
          <li>
            Key 이름에 <code>GEMINI_API_KEY</code>, Value에 발급받은 키를 입력하고{' '}
            <strong>Save</strong>를 누른 뒤 최신 배포를 <strong>Redeploy</strong>하면 완료됩니다.
          </li>
        </ol>
      </div>

      {/* 3. 시스템 유지·관리 및 백업 */}
      <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs">
        <div className="mb-4 flex items-center gap-2.5">
          <Wrench className="h-5 w-5 text-[#1E3A5F]" />
          <div>
            <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
              시스템 유지·관리 및 데이터 백업
            </h2>
            <p className="text-xs text-[#64748B]">
              교육 후에도 데이터를 안전하게 백업하고, 초기 샘플 데이터를 채우거나 보안 규칙을 갱신할 수 있습니다.
            </p>
          </div>
        </div>

        <div className="mb-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D4DCE6] bg-[#F4F7FA] px-4 py-2.5 text-xs font-semibold text-[#1E3A5F] transition hover:bg-[#E8EEF5]"
          >
            <Download className="h-4 w-4" />
            <span>전체 연구실 데이터 JSON 백업</span>
          </button>

          <button
            type="button"
            onClick={onSeedSampleData}
            disabled={isSeeding}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D8D3C8] bg-white px-4 py-2.5 text-xs font-semibold text-[#374151] transition hover:bg-slate-50 disabled:opacity-60"
          >
            <Database className="h-4 w-4" />
            <span>{isSeeding ? '채우는 중...' : '비어 있는 컬렉션에 샘플 데이터 채우기'}</span>
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#374151]">
              Firestore 3단계 권한 보안 규칙 (Firebase 콘솔 &gt; Firestore &gt; 규칙에 붙여넣기)
            </span>
            <button
              type="button"
              onClick={handleCopyRules}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8D3C8] px-2.5 py-1 text-xs font-medium text-[#1E3A5F] hover:bg-slate-50"
            >
              {copiedRules ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span>복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>규칙 복사</span>
                </>
              )}
            </button>
          </div>
          <pre className="max-h-56 overflow-auto rounded-xl bg-slate-900 p-4 text-[11px] leading-relaxed text-slate-100">
            {FIRESTORE_RULES_SNIPPET}
          </pre>
        </div>
      </div>
    </section>
  );
}

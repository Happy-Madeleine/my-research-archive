import { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  FileText,
  Search,
  Plus,
  ExternalLink,
  Pencil,
  Trash2,
  Tag,
  GraduationCap,
  Calendar,
  LogIn,
  LogOut,
  ShieldCheck,
  AlertCircle,
  Database,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, googleProvider, db, ADMIN_EMAIL } from './firebase';
import {
  INITIAL_RESEARCH_ITEMS,
  INITIAL_IDEA_ITEMS,
  IDEA_CATEGORIES,
} from './data/sampleData';
import ResearchModal from './components/ResearchModal';
import IdeaModal from './components/IdeaModal';

const STATUS_STYLE = {
  아이디어: 'bg-amber-50 text-amber-800 border-amber-200',
  '작성 중': 'bg-sky-50 text-sky-800 border-sky-200',
  '초고 완료': 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

function getTimeMillis(item) {
  if (item.createdAt && typeof item.createdAt.toMillis === 'function') {
    return item.createdAt.toMillis();
  }
  return 0;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('research');

  // 인증 상태
  const [user, setUser] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Firestore 데이터 상태
  const [researchItems, setResearchItems] = useState([]);
  const [ideaItems, setIdeaItems] = useState([]);
  const [isLoadingResearch, setIsLoadingResearch] = useState(true);
  const [isLoadingIdeas, setIsLoadingIdeas] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);

  // 연구 자료 필터/모달 상태
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('전체');
  const [isResearchModalOpen, setIsResearchModalOpen] = useState(false);
  const [editingResearch, setEditingResearch] = useState(null);

  // 콘텐츠 아이디어·초고 필터/모달 상태
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [isIdeaModalOpen, setIsIdeaModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);

  const isAdmin = Boolean(
    user?.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );

  // Firebase Auth 상태 구독
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Firestore 실시간 구독 (researchItems, contentIdeas)
  useEffect(() => {
    const unsubResearch = onSnapshot(
      collection(db, 'researchItems'),
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        items.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
        setResearchItems(items);
        setIsLoadingResearch(false);
      },
      (error) => {
        console.error('researchItems load error:', error);
        setStatusMessage(
          '연구 자료를 불러오는 중 문제가 발생했습니다. Firestore 보안 규칙을 확인해 주세요.'
        );
        setIsLoadingResearch(false);
      }
    );

    const unsubIdeas = onSnapshot(
      collection(db, 'contentIdeas'),
      (snapshot) => {
        const items = snapshot.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }));
        items.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
        setIdeaItems(items);
        setIsLoadingIdeas(false);
      },
      (error) => {
        console.error('contentIdeas load error:', error);
        setStatusMessage(
          '아이디어·초고 데이터를 불러오는 중 문제가 발생했습니다. Firestore 보안 규칙을 확인해 주세요.'
        );
        setIsLoadingIdeas(false);
      }
    );

    return () => {
      unsubResearch();
      unsubIdeas();
    };
  }, []);

  // 로그인 / 로그아웃
  const handleLogin = async () => {
    setStatusMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user') {
        console.error('Login error:', error);
        setStatusMessage(
          'Google 로그인에 실패했습니다. Firebase 승인된 도메인 설정을 확인해 주세요.'
        );
      }
    }
  };

  const handleLogout = async () => {
    setStatusMessage('');
    await signOut(auth);
  };

  // 샘플 데이터 일괄 채우기 (관리자 전용, 데이터가 비어 있을 때)
  const handleSeedSampleData = async () => {
    if (!isAdmin || isSeeding) return;
    setIsSeeding(true);
    setStatusMessage('');
    try {
      const batch = writeBatch(db);

      if (researchItems.length === 0) {
        INITIAL_RESEARCH_ITEMS.forEach((item) => {
          const { id: _ignored, ...rest } = item;
          const docRef = doc(collection(db, 'researchItems'));
          batch.set(docRef, {
            ...rest,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }

      if (ideaItems.length === 0) {
        INITIAL_IDEA_ITEMS.forEach((item) => {
          const { id: _ignored, ...rest } = item;
          const docRef = doc(collection(db, 'contentIdeas'));
          batch.set(docRef, {
            ...rest,
            createdAt: serverTimestamp(),
          });
        });
      }

      await batch.commit();
    } catch (error) {
      console.error('Seed error:', error);
      setStatusMessage(
        '샘플 데이터를 저장하지 못했습니다. Firestore 보안 규칙이 게시되었는지 확인해 주세요.'
      );
    } finally {
      setIsSeeding(false);
    }
  };

  // 모든 태그 추출
  const allTags = useMemo(() => {
    const tagSet = new Set();
    researchItems.forEach((item) =>
      (item.tags || []).forEach((tag) => tagSet.add(tag))
    );
    return ['전체', ...Array.from(tagSet)];
  }, [researchItems]);

  // 필터링된 연구 자료
  const filteredResearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return researchItems.filter((item) => {
      const tags = item.tags || [];
      const matchesTag = selectedTag === '전체' || tags.includes(selectedTag);
      const matchesQuery =
        !q ||
        (item.title || '').toLowerCase().includes(q) ||
        (item.summary || '').toLowerCase().includes(q) ||
        (item.source || '').toLowerCase().includes(q) ||
        tags.some((t) => t.toLowerCase().includes(q));
      return matchesTag && matchesQuery;
    });
  }, [researchItems, searchQuery, selectedTag]);

  // 필터링된 아이디어·초고
  const filteredIdeas = useMemo(() => {
    if (selectedCategory === '전체') return ideaItems;
    return ideaItems.filter((item) => item.category === selectedCategory);
  }, [ideaItems, selectedCategory]);

  // 연구 자료 Firestore CRUD
  const handleSaveResearch = async (itemData) => {
    if (!isAdmin) return;
    setStatusMessage('');
    const { id: _ignored, ...payload } = itemData;
    try {
      if (editingResearch) {
        await updateDoc(doc(db, 'researchItems', editingResearch.id), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await addDoc(collection(db, 'researchItems'), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      console.error('Save research error:', error);
      setStatusMessage('연구 자료 저장 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteResearch = async (id) => {
    if (!isAdmin) return;
    if (window.confirm('이 연구 자료를 목록에서 삭제할까요?')) {
      setStatusMessage('');
      try {
        await deleteDoc(doc(db, 'researchItems', id));
      } catch (error) {
        console.error('Delete research error:', error);
        setStatusMessage('연구 자료 삭제 중 오류가 발생했습니다.');
      }
    }
  };

  // 아이디어·초고 Firestore CRUD
  const handleSaveIdea = async (ideaData) => {
    if (!isAdmin) return;
    setStatusMessage('');
    const { id: _ignored, ...payload } = ideaData;
    try {
      if (editingIdea) {
        await updateDoc(doc(db, 'contentIdeas', editingIdea.id), payload);
      } else {
        await addDoc(collection(db, 'contentIdeas'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }
      if (selectedCategory !== '전체' && selectedCategory !== ideaData.category) {
        setSelectedCategory(ideaData.category);
      }
    } catch (error) {
      console.error('Save idea error:', error);
      setStatusMessage('아이디어·초고 저장 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteIdea = async (id) => {
    if (!isAdmin) return;
    if (window.confirm('이 아이디어·초고를 삭제할까요?')) {
      setStatusMessage('');
      try {
        await deleteDoc(doc(db, 'contentIdeas', id));
      } catch (error) {
        console.error('Delete idea error:', error);
        setStatusMessage('아이디어·초고 삭제 중 오류가 발생했습니다.');
      }
    }
  };

  const isLoading = isLoadingResearch || isLoadingIdeas;
  const needsSeed =
    isAdmin && !isLoading && (researchItems.length === 0 || ideaItems.length === 0);

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1E242B]">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E3A5F] text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-serif-kr text-lg font-bold tracking-tight text-[#1E242B] sm:text-xl">
                  나의 연구 아카이브 &amp; 아이디어 랩
                </h1>
                <p className="text-xs text-[#64748B]">
                  Academic Research Archive &amp; Content Studio
                </p>
              </div>
            </div>

            {/* 우측 로그인 / 권한 상태 */}
            <div className="flex flex-wrap items-center gap-2">
              {isAuthReady && (
                <>
                  {!user ? (
                    <button
                      type="button"
                      onClick={handleLogin}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#D4DCE6] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E3A5F] shadow-2xs transition hover:bg-[#F4F7FA]"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>관리자 로그인(Google)</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>관리자 ({user.email})</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                          <AlertCircle className="h-3.5 w-3.5" />
                          <span>관리자 권한이 없는 계정입니다 (읽기 전용)</span>
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5563] transition hover:bg-slate-50"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>로그아웃</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* 탭 메뉴 */}
          <nav
            className="flex w-full rounded-xl border border-[#E5E2DC] bg-[#F3F1EC] p-1 md:w-fit"
            aria-label="주요 메뉴"
          >
            <button
              type="button"
              onClick={() => setActiveTab('research')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition md:flex-initial ${
                activeTab === 'research'
                  ? 'bg-white text-[#1E3A5F] shadow-xs'
                  : 'text-[#5A6370] hover:text-[#1E242B]'
              }`}
            >
              <BookOpen className="h-4 w-4" />
              <span>연구 자료</span>
              <span className="rounded-full bg-[#E8EEF5] px-2 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                {researchItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('ideas')}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition md:flex-initial ${
                activeTab === 'ideas'
                  ? 'bg-white text-[#1E3A5F] shadow-xs'
                  : 'text-[#5A6370] hover:text-[#1E242B]'
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>콘텐츠 아이디어·초고</span>
              <span className="rounded-full bg-[#E8EEF5] px-2 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                {ideaItems.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* 오류/안내 배너 */}
        {statusMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* 관리자 초기 샘플 데이터 채우기 편의 배너 */}
        {needsSeed && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#D4DCE6] bg-[#F4F7FA] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#1E3A5F]">
                Firestore 데이터베이스가 비어 있습니다.
              </p>
              <p className="text-xs text-[#4B5563]">
                버튼을 한 번만 누르면 교육학 샘플 연구 자료와 초고 데이터를 바로 채울 수 있습니다.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSeedSampleData}
              disabled={isSeeding}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#162C49] disabled:opacity-60"
            >
              <Database className="h-4 w-4" />
              <span>{isSeeding ? '채우는 중...' : '샘플 데이터 채우기'}</span>
            </button>
          </div>
        )}

        {activeTab === 'research' ? (
          <section className="space-y-6">
            {/* 상단 컨트롤 바 */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7C8594]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="논문 제목, 요약, 출처, 태그로 검색하세요..."
                  className="w-full rounded-xl border border-[#DEDAD2] bg-white py-2.5 pr-4 pl-10 text-sm outline-none transition focus:border-[#1E3A5F] focus:ring-2 focus:ring-[#1E3A5F]/15"
                />
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingResearch(null);
                    setIsResearchModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#162C49]"
                >
                  <Plus className="h-4 w-4" />
                  <span>새 연구 자료 추가</span>
                </button>
              )}
            </div>

            {/* 태그 필터 */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-[#64748B]">
                <Tag className="h-3.5 w-3.5" />
                태그 필터:
              </span>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    selectedTag === tag
                      ? 'bg-[#1E3A5F] text-white'
                      : 'border border-[#E5E2DC] bg-white text-[#4B5563] hover:border-[#1E3A5F]/40 hover:text-[#1E3A5F]'
                  }`}
                >
                  {tag === '전체' ? '전체 보기' : `#${tag}`}
                </button>
              ))}
            </div>

            {/* 연구 자료 카드 목록 */}
            {isLoadingResearch ? (
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-12 text-center text-sm text-[#64748B]">
                연구 자료를 불러오는 중입니다...
              </div>
            ) : filteredResearch.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D3C8] bg-white/70 p-12 text-center">
                <p className="text-sm text-[#64748B]">
                  {researchItems.length === 0
                    ? '등록된 연구 자료가 없습니다.'
                    : '검색 조건에 맞는 연구 자료가 없습니다.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {filteredResearch.map((item) => (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-2xs transition hover:border-[#C8C2B6] hover:shadow-sm"
                  >
                    <div>
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-[#64748B]">
                          {item.source}
                        </span>
                        {isAdmin && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingResearch(item);
                                setIsResearchModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#1E3A5F]"
                              title="수정"
                              aria-label="연구 자료 수정"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteResearch(item.id)}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              title="삭제"
                              aria-label="연구 자료 삭제"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <h2 className="font-serif-kr mb-2 text-base font-bold leading-snug text-[#1E242B]">
                        {item.title}
                      </h2>

                      <p className="mb-4 text-sm leading-relaxed text-[#4B5563]">
                        {item.summary}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F1EFEA] pt-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(item.tags || []).map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => setSelectedTag(tag)}
                            className="rounded-md bg-[#F3F1EC] px-2.5 py-1 text-xs font-medium text-[#374151] transition hover:bg-[#E6E2D8]"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>

                      {item.linkUrl && (
                        <a
                          href={item.linkUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F4F7FA] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] transition hover:bg-[#E8EEF5]"
                        >
                          <span>{item.linkLabel || '자료 보기'}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-6">
            {/* 상단 컨트롤 바 */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {['전체', ...IDEA_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      selectedCategory === cat
                        ? 'bg-[#1E3A5F] text-white'
                        : 'border border-[#E5E2DC] bg-white text-[#4B5563] hover:border-[#1E3A5F]/40 hover:text-[#1E3A5F]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIdea(null);
                    setIsIdeaModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[#162C49]"
                >
                  <Plus className="h-4 w-4" />
                  <span>새 아이디어·초고 작성</span>
                </button>
              )}
            </div>

            {/* 아이디어·초고 카드 목록 */}
            {isLoadingIdeas ? (
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-12 text-center text-sm text-[#64748B]">
                아이디어·초고를 불러오는 중입니다...
              </div>
            ) : filteredIdeas.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8D3C8] bg-white/70 p-12 text-center">
                <p className="text-sm text-[#64748B]">
                  해당 카테고리에 작성된 아이디어·초고가 없습니다.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredIdeas.map((idea) => (
                  <article
                    key={idea.id}
                    className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs transition hover:border-[#C8C2B6]"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#F3F1EC] px-2.5 py-1 text-xs font-semibold text-[#1E3A5F]">
                          {idea.category}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            STATUS_STYLE[idea.status] ||
                            'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          {idea.status}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                          <Calendar className="h-3.5 w-3.5" />
                          {idea.updatedAt}
                        </span>
                      </div>

                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingIdea(idea);
                              setIsIdeaModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#1E3A5F]"
                            title="수정"
                            aria-label="아이디어 수정"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteIdea(idea.id)}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                            title="삭제"
                            aria-label="아이디어 삭제"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>

                    <h2 className="font-serif-kr mb-3 text-lg font-bold text-[#1E242B]">
                      {idea.title}
                    </h2>

                    <p className="whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
                      {idea.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* 하단 안내 푸터 */}
      <footer className="mx-auto max-w-5xl px-4 py-8 text-center text-xs text-[#7C8594] sm:px-6">
        {isAdmin
          ? '관리자 모드로 연결되어 있습니다. 추가·수정한 모든 자료는 Firestore에 실시간으로 저장됩니다.'
          : '방문자(읽기 전용) 모드입니다. 연구 자료와 초고 열람 및 검색이 가능합니다.'}
      </footer>

      {/* 모달 (관리자 전용) */}
      <ResearchModal
        isOpen={isResearchModalOpen}
        onClose={() => setIsResearchModalOpen(false)}
        onSave={handleSaveResearch}
        initialData={editingResearch}
      />

      <IdeaModal
        isOpen={isIdeaModalOpen}
        onClose={() => setIsIdeaModalOpen(false)}
        onSave={handleSaveIdea}
        initialData={editingIdea}
        defaultCategory={
          selectedCategory === '전체' ? IDEA_CATEGORIES[0] : selectedCategory
        }
      />
    </div>
  );
}

import { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  MessageSquareText,
  BookOpen,
  FileText,
  Sparkles,
  Settings,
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
  Lock,
  Globe,
  Database,
  Users,
  KeyRound,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { auth, googleProvider, db, ADMIN_EMAIL } from './firebase';
import {
  INITIAL_TOPICS,
  INITIAL_TASKS,
  INITIAL_MEETINGS,
  INITIAL_RESEARCH_ITEMS,
  INITIAL_IDEA_ITEMS,
  IDEA_CATEGORIES,
  TASK_STATUSES,
} from './data/sampleData';
import ResearchModal from './components/ResearchModal';
import IdeaModal from './components/IdeaModal';
import TopicModal from './components/TopicModal';
import TaskModal from './components/TaskModal';
import MeetingModal from './components/MeetingModal';
import AiLabPanel from './components/AiLabPanel';
import AdminPanel from './components/AdminPanel';
import ApiKeyModal, { GEMINI_KEY_STORAGE } from './components/ApiKeyModal';
import AiIdeaGenerator from './components/AiIdeaGenerator';

const IDEA_STATUS_STYLE = {
  아이디어: 'bg-amber-50 text-amber-800 border-amber-200',
  '작성 중': 'bg-sky-50 text-sky-800 border-sky-200',
  '초고 완료': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  '투고 중': 'bg-purple-50 text-purple-800 border-purple-200',
  '심사 중': 'bg-orange-50 text-orange-800 border-orange-200',
  '게재 확정': 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const PRIORITY_STYLE = {
  높음: 'bg-rose-50 text-rose-700 border-rose-200',
  보통: 'bg-slate-100 text-slate-700 border-slate-200',
  낮음: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

function getTimeMillis(item) {
  if (item.createdAt && typeof item.createdAt.toMillis === 'function') {
    return item.createdAt.toMillis();
  }
  return 0;
}

function VisibilityBadge({ visibility }) {
  if (visibility === 'public') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
        <Globe className="h-3 w-3" />
        공개
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
      <Lock className="h-3 w-3" />
      비공개
    </span>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  // 인증 및 권한 상태
  const [user, setUser] = useState(null);
  const [userRoleDoc, setUserRoleDoc] = useState(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Firestore 컬렉션 상태
  const [topics, setTopics] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [researchItems, setResearchItems] = useState([]);
  const [ideaItems, setIdeaItems] = useState([]);
  const [aiReports, setAiReports] = useState([]);
  const [labUsers, setLabUsers] = useState([]);
  const [isSeeding, setIsSeeding] = useState(false);

  // 필터/검색 상태
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('전체');
  const [selectedCategory, setSelectedCategory] = useState('전체');
  const [taskStatusFilter, setTaskStatusFilter] = useState('전체');

  // 모달 상태
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [editingTopic, setEditingTopic] = useState(null);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [editingMeeting, setEditingMeeting] = useState(null);

  const [isResearchModalOpen, setIsResearchModalOpen] = useState(false);
  const [editingResearch, setEditingResearch] = useState(null);

  const [isIdeaModalOpen, setIsIdeaModalOpen] = useState(false);
  const [editingIdea, setEditingIdea] = useState(null);

  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [hasApiKey, setHasApiKey] = useState(() =>
    Boolean(
      typeof window !== 'undefined' &&
        localStorage.getItem(GEMINI_KEY_STORAGE)
    )
  );

  const normalizedEmail = user?.email ? user.email.toLowerCase() : '';
  const isSuperAdmin = normalizedEmail === ADMIN_EMAIL.toLowerCase();
  const isAdmin = isSuperAdmin || userRoleDoc?.role === 'admin';
  const isResearcher = isAdmin || userRoleDoc?.role === 'researcher';
  const canEdit = isResearcher;

  // 1. Firebase Auth 상태 구독
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setUserRoleDoc(null);
      }
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // 2. 로그인한 사용자의 labUsers 권한 문서 구독
  useEffect(() => {
    if (!normalizedEmail) return;
    const unsubUserDoc = onSnapshot(
      doc(db, 'labUsers', normalizedEmail),
      (snap) => {
        setUserRoleDoc(snap.exists() ? snap.data() : null);
      },
      () => {
        setUserRoleDoc(null);
      }
    );
    return () => unsubUserDoc();
  }, [normalizedEmail]);

  // 3. 권한에 따라 Firestore 컬렉션 구독 (방문자는 visibility == 'public'만 쿼리)
  useEffect(() => {
    if (!isAuthReady) return;

    const topicsQuery = canEdit
      ? collection(db, 'researchTopics')
      : query(
          collection(db, 'researchTopics'),
          where('visibility', '==', 'public')
        );

    const researchQuery = canEdit
      ? collection(db, 'researchItems')
      : query(
          collection(db, 'researchItems'),
          where('visibility', '==', 'public')
        );

    const ideasQuery = canEdit
      ? collection(db, 'contentIdeas')
      : query(
          collection(db, 'contentIdeas'),
          where('visibility', '==', 'public')
        );

    const unsubTopics = onSnapshot(topicsQuery, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
      setTopics(list);
    });

    const unsubResearch = onSnapshot(researchQuery, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
      setResearchItems(list);
    });

    const unsubIdeas = onSnapshot(ideasQuery, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
      setIdeaItems(list);
    });

    let unsubTasks = () => {};
    let unsubMeetings = () => {};
    let unsubAi = () => {};
    let unsubLabUsers = () => {};

    if (canEdit) {
      unsubTasks = onSnapshot(collection(db, 'labTasks'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
        setTasks(list);
      });

      unsubMeetings = onSnapshot(collection(db, 'meetingLogs'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        setMeetings(list);
      });

      unsubAi = onSnapshot(collection(db, 'aiReports'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => getTimeMillis(b) - getTimeMillis(a));
        setAiReports(list);
      });
    } else {
      setTasks([]);
      setMeetings([]);
      setAiReports([]);
    }

    if (isAdmin) {
      unsubLabUsers = onSnapshot(collection(db, 'labUsers'), (snap) => {
        setLabUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      });
    } else {
      setLabUsers([]);
    }

    return () => {
      unsubTopics();
      unsubResearch();
      unsubIdeas();
      unsubTasks();
      unsubMeetings();
      unsubAi();
      unsubLabUsers();
    };
  }, [isAuthReady, canEdit, isAdmin]);

  // 방문자가 내부 전용 탭에 있을 경우 대시보드로 이동
  useEffect(() => {
    if (!canEdit && ['tasks', 'meetings', 'ai', 'admin'].includes(activeTab)) {
      setActiveTab('dashboard');
    }
    if (!isAdmin && activeTab === 'admin') {
      setActiveTab('dashboard');
    }
  }, [canEdit, isAdmin, activeTab]);

  // 로그인 / 로그아웃
  const handleLogin = async () => {
    setStatusMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      if (error.code !== 'auth/popup-closed-by-user') {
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

  // 초기 샘플 데이터 일괄 채우기 (관리자 전용)
  const handleSeedSampleData = async () => {
    if (!isAdmin || isSeeding) return;
    setIsSeeding(true);
    setStatusMessage('');
    try {
      const batch = writeBatch(db);

      if (topics.length === 0) {
        INITIAL_TOPICS.forEach((item) => {
          batch.set(doc(collection(db, 'researchTopics')), {
            ...item,
            createdAt: serverTimestamp(),
          });
        });
      }
      if (tasks.length === 0) {
        INITIAL_TASKS.forEach((item) => {
          batch.set(doc(collection(db, 'labTasks')), {
            ...item,
            createdAt: serverTimestamp(),
          });
        });
      }
      if (meetings.length === 0) {
        INITIAL_MEETINGS.forEach((item) => {
          batch.set(doc(collection(db, 'meetingLogs')), {
            ...item,
            createdAt: serverTimestamp(),
          });
        });
      }
      if (researchItems.length === 0) {
        INITIAL_RESEARCH_ITEMS.forEach((item) => {
          const { id: _ignored, ...rest } = item;
          batch.set(doc(collection(db, 'researchItems')), {
            ...rest,
            createdAt: serverTimestamp(),
          });
        });
      }
      if (ideaItems.length === 0) {
        INITIAL_IDEA_ITEMS.forEach((item) => {
          const { id: _ignored, ...rest } = item;
          batch.set(doc(collection(db, 'contentIdeas')), {
            ...rest,
            createdAt: serverTimestamp(),
          });
        });
      }

      await batch.commit();
    } catch (error) {
      console.error('Seed error:', error);
      setStatusMessage(
        '샘플 데이터를 채우지 못했습니다. 관리·보안 탭의 Firestore 보안 규칙이 게시되었는지 확인해 주세요.'
      );
    } finally {
      setIsSeeding(false);
    }
  };

  // CRUD: 연구 주제
  const handleSaveTopic = async (topicData) => {
    if (!canEdit) return;
    if (editingTopic) {
      await updateDoc(doc(db, 'researchTopics', editingTopic.id), topicData);
    } else {
      await addDoc(collection(db, 'researchTopics'), {
        ...topicData,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleDeleteTopic = async (id) => {
    if (!canEdit) return;
    if (window.confirm('이 연구 주제를 삭제할까요?')) {
      await deleteDoc(doc(db, 'researchTopics', id));
    }
  };

  // CRUD: 연구원 업무
  const handleSaveTask = async (taskData) => {
    if (!canEdit) return;
    if (editingTask) {
      await updateDoc(doc(db, 'labTasks', editingTask.id), taskData);
    } else {
      await addDoc(collection(db, 'labTasks'), {
        ...taskData,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleQuickTaskStatus = async (taskId, newStatus) => {
    if (!canEdit) return;
    await updateDoc(doc(db, 'labTasks', taskId), { status: newStatus });
  };

  const handleDeleteTask = async (id) => {
    if (!canEdit) return;
    if (window.confirm('이 업무를 삭제할까요?')) {
      await deleteDoc(doc(db, 'labTasks', id));
    }
  };

  // CRUD: 미팅 기록
  const handleSaveMeeting = async (meetingData) => {
    if (!canEdit) return;
    if (editingMeeting) {
      await updateDoc(doc(db, 'meetingLogs', editingMeeting.id), meetingData);
    } else {
      await addDoc(collection(db, 'meetingLogs'), {
        ...meetingData,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleDeleteMeeting = async (id) => {
    if (!canEdit) return;
    if (window.confirm('이 미팅 기록을 삭제할까요?')) {
      await deleteDoc(doc(db, 'meetingLogs', id));
    }
  };

  // CRUD: 연구 자료
  const handleSaveResearch = async (itemData) => {
    if (!canEdit) return;
    const { id: _ignored, ...payload } = itemData;
    if (editingResearch) {
      await updateDoc(doc(db, 'researchItems', editingResearch.id), payload);
    } else {
      await addDoc(collection(db, 'researchItems'), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  };

  const handleDeleteResearch = async (id) => {
    if (!canEdit) return;
    if (window.confirm('이 연구 자료를 삭제할까요?')) {
      await deleteDoc(doc(db, 'researchItems', id));
    }
  };

  // CRUD: 논문·초고
  const handleSaveIdea = async (ideaData) => {
    if (!canEdit) return;
    const { id: _ignored, ...payload } = ideaData;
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
  };

  const handleDeleteIdea = async (id) => {
    if (!canEdit) return;
    if (window.confirm('이 논문·초고를 삭제할까요?')) {
      await deleteDoc(doc(db, 'contentIdeas', id));
    }
  };

  // AI 리포트 & 사용자 권한 CRUD
  const handleSaveAiReport = async (report) => {
    if (!canEdit) return;
    await addDoc(collection(db, 'aiReports'), {
      ...report,
      createdAt: serverTimestamp(),
    });
  };

  const handleDeleteAiReport = async (id) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, 'aiReports', id));
  };

  const handleSaveLabUser = async (userData) => {
    if (!isAdmin) return;
    await setDoc(doc(db, 'labUsers', userData.email), {
      ...userData,
      updatedAt: serverTimestamp(),
    });
  };

  const handleDeleteLabUser = async (emailId) => {
    if (!isAdmin) return;
    if (window.confirm(`${emailId} 계정의 연구원 권한을 해제할까요?`)) {
      await deleteDoc(doc(db, 'labUsers', emailId));
    }
  };

  // 필터링된 연구 자료 & 논문
  const allTags = useMemo(() => {
    const tagSet = new Set();
    researchItems.forEach((item) =>
      (item.tags || []).forEach((tag) => tagSet.add(tag))
    );
    return ['전체', ...Array.from(tagSet)];
  }, [researchItems]);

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

  const filteredIdeas = useMemo(() => {
    if (selectedCategory === '전체') return ideaItems;
    return ideaItems.filter((item) => item.category === selectedCategory);
  }, [ideaItems, selectedCategory]);

  const filteredTasks = useMemo(() => {
    if (taskStatusFilter === '전체') return tasks;
    return tasks.filter((t) => t.status === taskStatusFilter);
  }, [tasks, taskStatusFilter]);

  const navItems = [
    { id: 'dashboard', label: '대시보드', icon: LayoutDashboard, show: true },
    { id: 'topics', label: '연구 주제', icon: FolderKanban, show: true },
    { id: 'tasks', label: '연구원 업무', icon: CheckSquare, show: canEdit },
    { id: 'meetings', label: '미팅 기록', icon: MessageSquareText, show: canEdit },
    { id: 'research', label: '연구 자료', icon: BookOpen, show: true },
    { id: 'ideas', label: '논문·초고', icon: FileText, show: true },
    { id: 'ai', label: 'AI 연구 분석', icon: Sparkles, show: canEdit },
    { id: 'admin', label: '관리·보안', icon: Settings, show: isAdmin },
  ].filter((item) => item.show);

  const needsSeed =
    isAdmin &&
    (topics.length === 0 ||
      tasks.length === 0 ||
      meetings.length === 0 ||
      researchItems.length === 0);

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1E242B]">
      {/* 상단 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#E5E2DC] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1E3A5F] text-white shadow-xs">
                <GraduationCap className="h-5 w-5" />
              </div>
              <div>
                <h1 className="font-serif-kr text-lg font-bold tracking-tight text-[#1E242B] sm:text-xl">
                  연구실 통합 관리 &amp; AI 리서치 랩
                </h1>
                <p className="text-xs text-[#64748B]">
                  Lab Topics · Tasks · Meetings · Papers · Gemini AI
                </p>
              </div>
            </div>

            {/* 로그인 & 3단계 권한 배지 */}
            <div className="flex flex-wrap items-center gap-2">
              {isAuthReady && (
                <>
                  {!user ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                        <Globe className="h-3.5 w-3.5" />
                        방문자 (공개 자료만 열람)
                      </span>
                      <button
                        type="button"
                        onClick={handleLogin}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E3A5F] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#162C49]"
                      >
                        <LogIn className="h-3.5 w-3.5" />
                        <span>연구원·관리자 로그인</span>
                      </button>
                    </>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          관리자 ({user.email})
                        </span>
                      ) : isResearcher ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
                          <Users className="h-3.5 w-3.5" />
                          연구원 ({user.email})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
                          <AlertCircle className="h-3.5 w-3.5" />
                          미등록 계정 — 공개 자료만 열람 가능
                        </span>
                      )}
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setIsApiKeyModalOpen(true)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                            hasApiKey
                              ? 'border-[#D4DCE6] bg-[#F4F7FA] text-[#1E3A5F] hover:bg-[#E8EEF5]'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          <span>AI 설정(Gemini API 키)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5E2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#4B5563] hover:bg-slate-50"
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

          {/* 네비게이션 탭 */}
          <nav
            className="flex gap-1 overflow-x-auto rounded-xl border border-[#E5E2DC] bg-[#F3F1EC] p-1"
            aria-label="연구실 메뉴"
          >
            {navItems.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                    activeTab === tab.id
                      ? 'bg-white text-[#1E3A5F] shadow-xs'
                      : 'text-[#5A6370] hover:text-[#1E242B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 메인 콘텐츠 */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {statusMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {needsSeed && (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#D4DCE6] bg-[#F4F7FA] p-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-[#1E3A5F]">
                비어 있는 연구실 데이터 컬렉션이 있습니다.
              </p>
              <p className="text-xs text-[#4B5563]">
                버튼을 누르면 연구 주제, 연구원 업무, 미팅 기록, 연구 자료 샘플을 한 번에 채울 수 있습니다.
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

        {/* 1. 대시보드 */}
        {activeTab === 'dashboard' && (
          <section className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
                <p className="text-xs font-medium text-[#64748B]">연구 주제</p>
                <p className="mt-1 text-2xl font-bold text-[#1E3A5F]">
                  {topics.length}건
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
                <p className="text-xs font-medium text-[#64748B]">
                  {canEdit ? '진행 중 업무' : '공개 연구 자료'}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#1E3A5F]">
                  {canEdit
                    ? `${tasks.filter((t) => t.status !== '완료').length}건`
                    : `${researchItems.length}건`}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
                <p className="text-xs font-medium text-[#64748B]">
                  {canEdit ? '누적 미팅 기록' : '공개 논문·칼럼'}
                </p>
                <p className="mt-1 text-2xl font-bold text-[#1E3A5F]">
                  {canEdit ? `${meetings.length}건` : `${ideaItems.length}건`}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-5">
                <p className="text-xs font-medium text-[#64748B]">
                  연구 자료·논문
                </p>
                <p className="mt-1 text-2xl font-bold text-[#1E3A5F]">
                  {researchItems.length + ideaItems.length}건
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 주제별 진행 현황 */}
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif-kr text-base font-bold text-[#1E242B]">
                    주요 연구 주제 진행 현황
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('topics')}
                    className="text-xs font-semibold text-[#1E3A5F] hover:underline"
                  >
                    전체 보기 →
                  </button>
                </div>
                <div className="space-y-4">
                  {topics.slice(0, 4).map((t) => (
                    <div key={t.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-[#1E242B]">
                          {t.title}
                        </span>
                        <span className="font-semibold text-[#1E3A5F]">
                          {t.progress ?? 0}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                        <div
                          className="h-full rounded-full bg-[#1E3A5F]"
                          style={{ width: `${t.progress ?? 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {topics.length === 0 && (
                    <p className="text-sm text-[#64748B]">
                      등록된 연구 주제가 없습니다.
                    </p>
                  )}
                </div>
              </div>

              {/* 최근 미팅 또는 공개 자료 요약 */}
              {canEdit ? (
                <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-serif-kr text-base font-bold text-[#1E242B]">
                      최근 연구실 미팅 &amp; AI 브리핑
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('ai')}
                      className="text-xs font-semibold text-[#1E3A5F] hover:underline"
                    >
                      AI 분석 실행 →
                    </button>
                  </div>
                  {meetings[0] ? (
                    <div className="space-y-2 rounded-xl bg-[#FAF9F6] p-4">
                      <div className="flex items-center justify-between text-xs text-[#64748B]">
                        <span>{meetings[0].topicTitle}</span>
                        <span>{meetings[0].date}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#1E242B]">
                        {meetings[0].title}
                      </p>
                      <p className="text-xs leading-relaxed text-[#4B5563]">
                        {meetings[0].summary}
                      </p>
                    </div>
                  ) : (
                    <p className="text-sm text-[#64748B]">
                      최근 미팅 기록이 없습니다.
                    </p>
                  )}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#E5E2DC] bg-white p-6">
                  <h2 className="font-serif-kr mb-2 text-base font-bold text-[#1E242B]">
                    연구실 방문자 안내
                  </h2>
                  <p className="text-sm leading-relaxed text-[#4B5563]">
                    현재 방문자(공개 열람) 모드로 접속 중입니다. 전체 공개된 연구 주제, 연구 자료 및 발표 논문·칼럼을 자유롭게 열람하실 수 있습니다. 연구실 내부 미팅 기록과 미공개 자료는 등록된 연구원 로그인 후 이용 가능합니다.
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 2. 연구 주제 */}
        {activeTab === 'topics' && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
                연구 주제별 진행 상황
              </h2>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTopic(null);
                    setIsTopicModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#162C49]"
                >
                  <Plus className="h-4 w-4" />
                  <span>새 연구 주제</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {topics.map((topic) => (
                <article
                  key={topic.id}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-2xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[#E8EEF5] px-2.5 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                        {topic.status}
                      </span>
                      <VisibilityBadge visibility={topic.visibility} />
                    </div>
                    {canEdit && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTopic(topic);
                            setIsTopicModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1E3A5F]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTopic(topic.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                  <h3 className="font-serif-kr mb-1.5 text-base font-bold text-[#1E242B]">
                    {topic.title}
                  </h3>
                  <p className="mb-4 text-sm text-[#4B5563]">
                    {topic.description}
                  </p>
                  <div className="space-y-1.5 border-t border-[#F1EFEA] pt-3">
                    <div className="flex justify-between text-xs text-[#64748B]">
                      <span>책임: {topic.lead}</span>
                      <span className="font-semibold text-[#1E3A5F]">
                        진척률 {topic.progress ?? 0}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#EFECE6]">
                      <div
                        className="h-full rounded-full bg-[#1E3A5F]"
                        style={{ width: `${topic.progress ?? 0}%` }}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 3. 연구원 업무 (연구원/관리자 전용) */}
        {activeTab === 'tasks' && canEdit && (
          <section className="space-y-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {['전체', ...TASK_STATUSES].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTaskStatusFilter(st)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      taskStatusFilter === st
                        ? 'bg-[#1E3A5F] text-white'
                        : 'border border-[#E5E2DC] bg-white text-[#4B5563]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setIsTaskModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#162C49]"
              >
                <Plus className="h-4 w-4" />
                <span>새 업무 등록</span>
              </button>
            </div>

            <div className="space-y-3">
              {filteredTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                          PRIORITY_STYLE[task.priority] || PRIORITY_STYLE['보통']
                        }`}
                      >
                        {task.priority || '보통'}
                      </span>
                      <span className="text-xs font-medium text-[#64748B]">
                        {task.topicTitle}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#1E242B]">
                      {task.title}
                    </p>
                    <p className="text-xs text-[#64748B]">
                      담당: {task.assignee}
                      {task.dueDate ? ` · 마감: ${task.dueDate}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={task.status}
                      onChange={(e) =>
                        handleQuickTaskStatus(task.id, e.target.value)
                      }
                      className="rounded-xl border border-[#D8D3C8] bg-[#FAF9F6] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] outline-none"
                    >
                      {TASK_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setIsTaskModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1E3A5F]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              {filteredTasks.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#D8D3C8] bg-white/70 p-10 text-center text-sm text-[#64748B]">
                  해당 상태의 업무가 없습니다.
                </div>
              )}
            </div>
          </section>
        )}

        {/* 4. 미팅 기록 (연구원/관리자 전용) */}
        {activeTab === 'meetings' && canEdit && (
          <section className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-kr text-lg font-bold text-[#1E242B]">
                연구실 미팅 기록
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEditingMeeting(null);
                  setIsMeetingModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2 text-sm font-medium text-white hover:bg-[#162C49]"
              >
                <Plus className="h-4 w-4" />
                <span>새 미팅 기록</span>
              </button>
            </div>

            <div className="space-y-4">
              {meetings.map((meeting) => (
                <article
                  key={meeting.id}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#E8EEF5] px-2.5 py-0.5 text-xs font-semibold text-[#1E3A5F]">
                        {meeting.topicTitle}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
                        <Calendar className="h-3.5 w-3.5" />
                        {meeting.date}
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMeeting(meeting);
                          setIsMeetingModalOpen(true);
                        }}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1E3A5F]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteMeeting(meeting.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <h3 className="font-serif-kr mb-1 text-base font-bold text-[#1E242B]">
                    {meeting.title}
                  </h3>
                  {meeting.attendees && (
                    <p className="mb-3 text-xs text-[#64748B]">
                      참석자: {meeting.attendees}
                    </p>
                  )}
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
                    {meeting.summary}
                  </p>
                  {meeting.actionItemsText && (
                    <div className="mt-4 rounded-xl bg-[#FAF9F6] p-3.5 text-xs leading-relaxed text-[#374151]">
                      <p className="mb-1 font-semibold text-[#1E3A5F]">
                        후속 조치 메모
                      </p>
                      <p className="whitespace-pre-line">
                        {meeting.actionItemsText}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 5. 연구 자료 */}
        {activeTab === 'research' && (
          <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7C8594]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="논문 제목, 요약, 출처, 태그로 검색하세요..."
                  className="w-full rounded-xl border border-[#DEDAD2] bg-white py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[#1E3A5F]"
                />
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingResearch(null);
                    setIsResearchModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#162C49]"
                >
                  <Plus className="h-4 w-4" />
                  <span>새 연구 자료 추가</span>
                </button>
              )}
            </div>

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
                      : 'border border-[#E5E2DC] bg-white text-[#4B5563]'
                  }`}
                >
                  {tag === '전체' ? '전체 보기' : `#${tag}`}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredResearch.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-white p-5 shadow-2xs"
                >
                  <div>
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#64748B]">
                          {item.source}
                        </span>
                        {canEdit && (
                          <VisibilityBadge visibility={item.visibility} />
                        )}
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResearch(item);
                              setIsResearchModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1E3A5F]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteResearch(item.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
                          className="rounded-md bg-[#F3F1EC] px-2.5 py-1 text-xs font-medium text-[#374151]"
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
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DCE6] bg-[#F4F7FA] px-3 py-1.5 text-xs font-semibold text-[#1E3A5F] hover:bg-[#E8EEF5]"
                      >
                        <span>{item.linkLabel || '자료 보기'}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 6. 논문·초고 현황 */}
        {activeTab === 'ideas' && (
          <section className="space-y-6">
            {isAdmin && (
              <AiIdeaGenerator
                researchItems={researchItems}
                hasApiKey={hasApiKey}
                onOpenApiKeyModal={() => setIsApiKeyModalOpen(true)}
                onSaveToFirestore={async (draftData) => {
                  await addDoc(collection(db, 'contentIdeas'), {
                    ...draftData,
                    createdAt: serverTimestamp(),
                  });
                  if (
                    selectedCategory !== '전체' &&
                    selectedCategory !== draftData.category
                  ) {
                    setSelectedCategory('전체');
                  }
                }}
              />
            )}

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
                        : 'border border-[#E5E2DC] bg-white text-[#4B5563]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingIdea(null);
                    setIsIdeaModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1E3A5F] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#162C49]"
                >
                  <Plus className="h-4 w-4" />
                  <span>새 논문·초고 작성</span>
                </button>
              )}
            </div>

            <div className="space-y-4">
              {filteredIdeas.map((idea) => (
                <article
                  key={idea.id}
                  className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-2xs"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#F3F1EC] px-2.5 py-1 text-xs font-semibold text-[#1E3A5F]">
                        {idea.category}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          IDEA_STATUS_STYLE[idea.status] ||
                          'border-slate-200 bg-slate-50 text-slate-700'
                        }`}
                      >
                        {idea.status}
                      </span>
                      {idea.targetJournal && (
                        <span className="text-xs font-medium text-[#64748B]">
                          · {idea.targetJournal}
                        </span>
                      )}
                      {canEdit && (
                        <VisibilityBadge visibility={idea.visibility} />
                      )}
                    </div>

                    {canEdit && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIdea(idea);
                            setIsIdeaModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1E3A5F]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteIdea(idea.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <h2 className="font-serif-kr mb-2 text-lg font-bold text-[#1E242B]">
                    {idea.title}
                  </h2>

                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#4B5563]">
                    {idea.content}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 7. AI 연구 분석 (연구원/관리자 전용) */}
        {activeTab === 'ai' && canEdit && (
          <AiLabPanel
            topics={topics}
            tasks={tasks}
            meetings={meetings}
            researchItems={researchItems}
            papers={ideaItems}
            aiReports={aiReports}
            isAdmin={isAdmin}
            onAddTaskFromAi={async (taskData) => {
              await addDoc(collection(db, 'labTasks'), {
                ...taskData,
                createdAt: serverTimestamp(),
              });
            }}
            onSaveAiReport={handleSaveAiReport}
            onDeleteAiReport={handleDeleteAiReport}
          />
        )}

        {/* 8. 관리·보안 설정 (관리자 전용) */}
        {activeTab === 'admin' && isAdmin && (
          <AdminPanel
            labUsers={labUsers}
            onSaveLabUser={handleSaveLabUser}
            onDeleteLabUser={handleDeleteLabUser}
            onSeedSampleData={handleSeedSampleData}
            isSeeding={isSeeding}
            exportPayload={{
              exportedAt: new Date().toISOString(),
              topics,
              tasks,
              meetings,
              researchItems,
              ideaItems,
              aiReports,
              labUsers,
            }}
          />
        )}
      </main>

      {/* 모달 */}
      <TopicModal
        isOpen={isTopicModalOpen}
        onClose={() => setIsTopicModalOpen(false)}
        onSave={handleSaveTopic}
        initialData={editingTopic}
      />

      <TaskModal
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSave={handleSaveTask}
        initialData={editingTask}
        topics={topics}
      />

      <MeetingModal
        isOpen={isMeetingModalOpen}
        onClose={() => setIsMeetingModalOpen(false)}
        onSave={handleSaveMeeting}
        initialData={editingMeeting}
        topics={topics}
      />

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

      {isAdmin && (
        <ApiKeyModal
          isOpen={isApiKeyModalOpen}
          onClose={() => setIsApiKeyModalOpen(false)}
          onKeyChange={(val) => setHasApiKey(Boolean(val))}
        />
      )}
    </div>
  );
}

export const TOPIC_STATUSES = ['기획', '진행중', '완료'];
export const TASK_STATUSES = ['할 일', '진행중', '검토중', '완료'];
export const TASK_PRIORITIES = ['높음', '보통', '낮음'];

export const IDEA_CATEGORIES = [
  '학술논문',
  '강의안',
  '칼럼',
  '연구 노트',
  '발표 자료',
];

export const IDEA_STATUSES = [
  '아이디어',
  '작성 중',
  '초고 완료',
  '투고 중',
  '심사 중',
  '게재 확정',
];

export const INITIAL_TOPICS = [
  {
    title: '생성형 AI 기반 대학 글쓰기 교수모형 개발',
    description:
      '비판적 사고력과 질문 생성 역량을 중심으로 한 과정 중심 글쓰기 수업 설계 및 효과성 검증 연구',
    status: '진행중',
    progress: 70,
    lead: '김은경 교수',
    visibility: 'public',
  },
  {
    title: '예비교사 TPACK 역량 강화 블렌디드 연수 프로그램',
    description:
      '사범대학 예비교사를 대상으로 교과 내용·교수법·테크놀로지 통합 수업 설계 역량을 기르는 8주 모듈 개발',
    status: '진행중',
    progress: 45,
    lead: '박지훈 연구원',
    visibility: 'private',
  },
  {
    title: '학습분석(Learning Analytics) 기반 형성평가 피드백 대시보드',
    description:
      'LMS 학습 로그를 활용해 학습 부진 징후를 조기에 포착하고 맞춤형 서술형 피드백을 제공하는 프로토타입 연구',
    status: '기획',
    progress: 20,
    lead: '이서연 연구원',
    visibility: 'private',
  },
];

export const INITIAL_TASKS = [
  {
    title: '대학 글쓰기 수업 사전·사후 설문 데이터 코딩 및 신뢰도 검증',
    topicTitle: '생성형 AI 기반 대학 글쓰기 교수모형 개발',
    assignee: '박지훈 연구원',
    status: '진행중',
    priority: '높음',
    dueDate: '2026-12-24',
  },
  {
    title: 'KCI 투고용 영문 초록 및 참고문헌 APA 7판 최종 교정',
    topicTitle: '생성형 AI 기반 대학 글쓰기 교수모형 개발',
    assignee: '김은경 교수',
    status: '검토중',
    priority: '높음',
    dueDate: '2026-12-28',
  },
  {
    title: '예비교사 TPACK 워크숍 1~4주차 교안 초안 작성',
    topicTitle: '예비교사 TPACK 역량 강화 블렌디드 연수 프로그램',
    assignee: '이서연 연구원',
    status: '할 일',
    priority: '보통',
    dueDate: '2027-01-05',
  },
  {
    title: 'IRB 심의 신청서 및 연구 참여 동의서 양식 점검',
    topicTitle: '학습분석(Learning Analytics) 기반 형성평가 피드백 대시보드',
    assignee: '박지훈 연구원',
    status: '완료',
    priority: '보통',
    dueDate: '2026-12-15',
  },
];

export const INITIAL_MEETINGS = [
  {
    title: '12월 3주차 연구실 정기 세미나 — AI 글쓰기 논문 투고 점검',
    date: '2026-12-17',
    topicTitle: '생성형 AI 기반 대학 글쓰기 교수모형 개발',
    attendees: '김은경 교수, 박지훈 연구원, 이서연 연구원',
    summary:
      '2학기 글쓰기 수업 실험집단(N=42)과 통제집단(N=40)의 질문 생성 수준 분석 결과를 검토함. 비판적 성찰 지표에서 유의미한 향상(p<.01)이 확인되어 논의(Discussion) 섹션을 보강하기로 결정함.',
    actionItemsText:
      '- 박지훈: 질적 인터뷰 코딩 결과표 정리 (12/24까지)\n- 김은경: 논의 섹션 시사점 문단 보완 후 투고 준비',
  },
  {
    title: '예비교사 TPACK 연수 프로그램 킥오프 미팅',
    date: '2026-12-11',
    topicTitle: '예비교사 TPACK 역량 강화 블렌디드 연수 프로그램',
    attendees: '김은경 교수, 이서연 연구원',
    summary:
      '예비교사들이 가장 어려워하는 테크놀로지 통합 수업 시나리오 3종을 선정함. 1~2주차에는 기본 도구 탐색, 3~4주차에는 실제 수업 지도안 제작 실습으로 구성하기로 합의함.',
    actionItemsText:
      '- 이서연: 1~4주차 교안 초안 및 루브릭 초안 작성\n- 다음 미팅에서 파일럿 테스트 일정 확정',
  },
];

export const INITIAL_RESEARCH_ITEMS = [
  {
    id: 'res-1',
    title: '생성형 AI 시대의 대학 글쓰기 교육 재설계',
    source: '한국교육공학연구 · 2025',
    summary:
      '대학생의 비판적 사고력과 질문 생성 역량을 중심으로, 생성형 AI를 학습 파트너로 활용하는 과정 중심 글쓰기 수업 모형을 제안합니다.',
    tags: ['AI교육', '고등교육', '교수설계'],
    linkUrl: 'https://scholar.google.com',
    linkLabel: '논문 보기',
    visibility: 'public',
  },
  {
    id: 'res-2',
    title: '자기주도학습 역량 강화를 위한 형성평가 피드백 전략',
    source: '교육평가연구 · 2024',
    summary:
      '단순 점수 제공이 아닌 학습자의 메타인지를 자극하는 서술형 피드백이 학업 성취와 학습 지속 의향에 미치는 영향을 분석했습니다.',
    tags: ['형성평가', '자기주도학습', '교육평가'],
    linkUrl: 'https://drive.google.com',
    linkLabel: 'Google Drive',
    visibility: 'public',
  },
  {
    id: 'res-3',
    title: '디지털 리터러시와 예비교사의 테크놀로지 통합 역량(TPACK)',
    source: '교사교육연구 · 2024',
    summary:
      '예비교사들이 실제 수업 설계 맥락에서 디지털 도구를 교과 내용과 교수법에 유기적으로 결합하는 데 필요한 지원 요소를 도출했습니다.',
    tags: ['TPACK', '교사교육', '디지털리터러시'],
    linkUrl: 'https://scholar.google.com',
    linkLabel: '논문 보기',
    visibility: 'public',
  },
  {
    id: 'res-4',
    title: '[미공개] 2026-2학기 실험집단 학습 로그 기초 통계 요약',
    source: '연구실 내부 자료 · 2026',
    summary:
      '현재 투고 준비 중인 논문 분석용 내부 데이터셋 요약본입니다. 관리자 및 등록된 연구원에게만 표시됩니다.',
    tags: ['내부데이터', 'AI교육', '통계분석'],
    linkUrl: 'https://drive.google.com',
    linkLabel: '내부 Drive',
    visibility: 'private',
  },
];

export const INITIAL_IDEA_ITEMS = [
  {
    id: 'idea-1',
    title: '생성형 AI 활용 과정 중심 글쓰기 수업 효과성 분석',
    category: '학술논문',
    status: '투고 중',
    targetJournal: '한국교육공학연구',
    visibility: 'private',
    updatedAt: '2026-12-18',
    content:
      '실험집단과 통제집단의 사전-사후 검사 결과를 바탕으로, AI 피드백 수용도와 비판적 질문 생성 능력 간의 매개효과를 검증한 논문 초고입니다.',
  },
  {
    id: 'idea-2',
    title: 'AI가 답을 알려주는 시대, 교수자는 무엇을 질문해야 하는가',
    category: '칼럼',
    status: '게재 확정',
    targetJournal: '대학지성 칼럼',
    visibility: 'public',
    updatedAt: '2026-12-15',
    content:
      '학생들이 AI에게 정답을 빠르게 얻을 수 있게 된 지금, 강의실의 중심은 "정답 암기"에서 "문제 정의와 맥락 해석"으로 이동하고 있습니다.',
  },
  {
    id: 'idea-3',
    title: '2026 학부 세미나 PBL 루브릭 개선 메모',
    category: '연구 노트',
    status: '아이디어',
    targetJournal: '내부 세미나용',
    visibility: 'private',
    updatedAt: '2026-12-10',
    content:
      '- 기존 루브릭에서 "협업 기여도" 항목이 다소 추상적이라는 학생 피드백 반영 필요\n- 중간 점검(4주차) 단계에서 동료 피드백 연습 워크숍 추가 검토',
  },
];

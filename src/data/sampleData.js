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
  },
  {
    id: 'res-4',
    title: '프로젝트 기반 학습(PBL)에서 동료 평가의 신뢰도 분석',
    source: '교육방법연구 · 2023',
    summary:
      '명확한 루브릭 안내와 사전 평가 훈련이 팀 프로젝트 동료 평가의 공정성과 학생 수용도를 어떻게 높이는지 실증적으로 검증했습니다.',
    tags: ['PBL', '교육평가', '협동학습'],
    linkUrl: 'https://drive.google.com',
    linkLabel: 'Google Drive',
  },
  {
    id: 'res-5',
    title: '에듀테크 활용 수업에서의 학습자 정서적 몰입 요인',
    source: '교육정보미디어연구 · 2025',
    summary:
      '온라인·블렌디드 수업 환경에서 교수자의 즉각적 상호작용과 심리적 안전감이 학습자의 정서적 몰입에 미치는 긍정적 효과를 다룹니다.',
    tags: ['에듀테크', '학습몰입', '교수설계'],
    linkUrl: 'https://scholar.google.com',
    linkLabel: '논문 보기',
  },
];

export const INITIAL_IDEA_ITEMS = [
  {
    id: 'idea-1',
    title: '코딩 입문자를 위한 교육 연구 아카이브 만들기 (1~2교시 교안)',
    category: '강의안',
    status: '작성 중',
    updatedAt: '2026-12-18',
    content:
      '1교시: 개발 환경 점검 및 내 컴퓨터에 로컬 서버 띄워보기\n- 어려운 용어 대신 "내 컴퓨터 안의 작은 실험실" 개념으로 설명하기\n\n2교시: 샘플 데이터로 화면을 확인한 뒤 GitHub에 올리고 Vercel로 세상과 연결하기\n- 학생들이 직접 연구 자료 카드를 추가하고 수정해 보는 실습 포함',
  },
  {
    id: 'idea-2',
    title: 'AI가 답을 알려주는 시대, 교수자는 무엇을 질문해야 하는가',
    category: '칼럼',
    status: '초고 완료',
    updatedAt: '2026-12-15',
    content:
      '학생들이 AI에게 정답을 빠르게 얻을 수 있게 된 지금, 강의실의 중심은 "정답 암기"에서 "문제 정의와 맥락 해석"으로 이동하고 있습니다.\n\n좋은 질문은 단순한 정보 검색이 아니라, 자신의 경험과 데이터를 연결해 새로운 가설을 세우는 과정에서 나옵니다. 이번 학기 수업을 통해 관찰한 학생들의 변화 사례 3가지를 중심으로 칼럼을 마무리할 예정입니다.',
  },
  {
    id: 'idea-3',
    title: '2026 학부 세미나 PBL 루브릭 개선 메모',
    category: '연구 노트',
    status: '아이디어',
    updatedAt: '2026-12-10',
    content:
      '- 기존 루브릭에서 "협업 기여도" 항목이 다소 추상적이라는 학생 피드백 반영 필요\n- 중간 점검(4주차) 단계에서 동료 피드백을 1회 미리 연습하는 미니 워크숍 추가 검토\n- 관련 선행연구(res-4)의 평가 기준표 참고하여 4단계 척도로 재구성하기',
  },
];

export const IDEA_CATEGORIES = ['강의안', '칼럼', '연구 노트', '발표 자료'];
export const IDEA_STATUSES = ['아이디어', '작성 중', '초고 완료'];

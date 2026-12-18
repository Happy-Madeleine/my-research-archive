const FIREBASE_WEB_API_KEY = 'AIzaSyB-ITPdWXUxc_4xEd3W9qjc3gLxqvhsqnY';

async function verifyFirebaseToken(authHeader) {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const user = data?.users?.[0];
  if (!user?.email) return null;
  return { email: user.email, uid: user.localId };
}

export default async function handler(req, res) {
  // GET: API 키 설정 상태만 안전하게 확인 (키 값은 절대 반환하지 않음)
  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(process.env.GEMINI_API_KEY),
      model: 'gemini-2.5-flash',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error:
        'Vercel 환경변수에 GEMINI_API_KEY가 아직 등록되지 않았습니다. 관리·보안 설정 탭의 가이드를 참고해 키를 등록해 주세요.',
      code: 'API_KEY_MISSING',
    });
  }

  const verifiedUser = await verifyFirebaseToken(req.headers.authorization);
  if (!verifiedUser) {
    return res.status(401).json({
      error: '로그인이 필요하거나 인증 토큰이 유효하지 않습니다.',
      code: 'UNAUTHORIZED',
    });
  }

  const {
    scopeLabel = '연구실 전체',
    topics = [],
    tasks = [],
    meetings = [],
    researchItems = [],
    papers = [],
    customQuestion = '',
  } = req.body || {};

  const prompt = `당신은 대학 교육학 연구실의 수석 연구 코디네이터 AI입니다.
아래에 제공된 연구실의 주제, 업무, 미팅 기록, 연구자료, 논문 작성 현황을 종합적으로 분석해 주세요.

[분석 범위]: ${scopeLabel}
[추가 요청사항]: ${customQuestion || '없음 (전반적인 연구 진행상황 파악 및 후속 업무 도출)'}

[1. 연구 주제 목록]
${JSON.stringify(topics, null, 2)}

[2. 연구원 업무 현황]
${JSON.stringify(tasks, null, 2)}

[3. 최근 미팅 기록]
${JSON.stringify(meetings, null, 2)}

[4. 축적된 연구 자료]
${JSON.stringify(researchItems, null, 2)}

[5. 논문·초고 작성 현황]
${JSON.stringify(papers, null, 2)}

반드시 아래 JSON 형식으로만 한국어로 응답하세요:
{
  "overview": "현재 연구 진행 상황과 핵심 흐름을 3~5문장으로 명료하게 요약",
  "progressAssessment": "주제별/논문별 진척도 평가 및 잘 진행되고 있는 점",
  "bottlenecks": ["주의가 필요한 병목 지점이나 미완료 리스크 1", "리스크 2"],
  "nextActions": [
    {
      "title": "구체적인 후속 연구 업무 제목 (동사로 끝나는 실행형)",
      "assignee": "담당자 이름 또는 미지정",
      "priority": "높음 또는 보통 또는 낮음",
      "rationale": "미팅 기록/연구자료를 근거로 이 업무가 필요한 이유"
    }
  ]
}`;

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.3,
          },
        }),
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return res.status(502).json({
        error: 'Gemini API 호출 중 오류가 발생했습니다.',
        detail: errText,
      });
    }

    const geminiData = await geminiRes.json();
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return res.status(200).json({
      ...parsed,
      analyzedBy: verifiedUser.email,
      analyzedAt: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({
      error: 'AI 분석 결과를 처리하는 중 오류가 발생했습니다.',
      detail: error.message,
    });
  }
}

// Demo content for scripts/seed-demo.ts: 8 hand-written people with connected
// stories, plus building blocks to generate ~92 more. Every company, person,
// phone number (010-0xxx-xxxx is never assigned) and email (.example domain) is fictional.
import type { Briefing, RelationshipType } from "@/db/schema";

export type DemoNote = { daysAgo: number; place?: string; body: string; summary: string };
export type DemoFollowUp = { text: string; done?: boolean; fromNote?: number };

export type DemoPerson = {
  name: string;
  company: string;
  title: string;
  industry: string;
  phone: string;
  email: string;
  firstMetPlace: string;
  relationshipTypes: RelationshipType[];
  tags: string[];
  cardDetails?: string;
  notes: DemoNote[]; // oldest first
  followUps: DemoFollowUp[];
  summary: string;
  briefing?: Briefing;
  /** A newest note still waiting for review (shows the review screen in the demo). */
  pendingReview?: {
    daysAgo: number;
    body: string;
    proposal: {
      summary: string;
      fieldChanges: { field: "company" | "title" | "phone" | "email"; value: string; reason: string }[];
      relationshipTypes: RelationshipType[];
      tags: string[];
      followUps: string[];
    };
  };
};

// ---------------------------------------------------------------------------------------
// Showcase people
// ---------------------------------------------------------------------------------------

export const SHOWCASE: DemoPerson[] = [
  {
    name: "정하윤",
    company: "새벽인베스트먼트",
    title: "파트너",
    industry: "벤처캐피털",
    phone: "010-0412-7781",
    email: "hayoon.jung@saebyeok-invest.example",
    firstMetPlace: "판교 테크 밋업",
    relationshipTypes: ["investor"],
    tags: ["벤처캐피털", "B2B SaaS", "와인", "러닝", "숫자에 강함"],
    cardDetails: "투자본부\n서울시 강남구 테헤란로 (가상 주소)\nwww.saebyeok-invest.example",
    notes: [
      {
        daysAgo: 241,
        body: "판교 테크 밋업 패널 끝나고 명함 교환. 새벽인베스트먼트 파트너, B2B SaaS 위주로 시리즈A 리드한다고. 우리 서비스 이야기 듣고 리텐션 지표가 궁금하다고 함. 러닝 크루 운영 중, 주말마다 한강 10km.",
        summary: "판교 테크 밋업에서 처음 만남. B2B SaaS 시리즈A를 주로 리드하며 우리 리텐션 지표에 관심을 보임. 주말마다 한강에서 러닝을 함.",
      },
      {
        daysAgo: 118,
        body: "역삼 사무실에서 미팅. IR 덱 1차 피드백: 시장 규모 장표가 약하고 코호트 리텐션을 앞에 두라고. 월간 KPI를 3개월 정도 받아 보고 판단하고 싶다고 함. 내추럴 와인 좋아해서 성수 와인바 추천해 줌.",
        summary: "IR 덱 피드백을 받음: 시장 규모 근거 보강, 코호트 리텐션을 앞으로. 3개월간 월간 KPI를 보고 투자 판단하겠다고 함.",
      },
      {
        daysAgo: 16,
        body: "광화문 커피 미팅. 3호 펀드 결성 마무리 단계, 내년 상반기에 AI 붙은 B2B 소프트웨어를 집중적으로 본다고. 우리 9월 KPI 좋게 봤다고. AI 에이전트 쪽 창업자 소개해 달라고 해서 딥로직스 김도현 대표 연결해 드리기로 함. 딸이 이번에 초등학교 입학.",
        summary: "3호 펀드 결성 막바지, 내년 상반기 AI 기반 B2B 소프트웨어 집중 투자 예정. 9월 KPI를 긍정적으로 봄. AI 에이전트 창업자 소개를 요청해 딥로직스 김도현 대표를 연결하기로 함.",
      },
    ],
    followUps: [
      { text: "IR 덱 수정본 공유하기 (시장 규모·코호트 리텐션 보강)", done: true, fromNote: 1 },
      { text: "10월 월간 KPI 리포트 보내기", fromNote: 2 },
      { text: "딥로직스 김도현 대표 소개 메일 보내기", fromNote: 2 },
      { text: "딸 초등학교 입학 축하 인사 챙기기", fromNote: 2 },
    ],
    summary:
      "새벽인베스트먼트 파트너로 B2B SaaS 시리즈A를 주로 리드한다. 숫자에 강하고 코호트 리텐션 같은 지표를 중시한다. 3호 펀드 결성 막바지로 내년 상반기에 AI 기반 B2B 소프트웨어를 집중적으로 볼 예정이며, 우리 월간 KPI를 지켜보며 투자 검토 중이다. 러닝과 내추럴 와인을 좋아한다.",
    briefing: {
      keyFacts: [
        "새벽인베스트먼트 파트너, B2B SaaS 시리즈A 리드 투자자",
        "지표 중심: 코호트 리텐션과 월간 KPI를 3개월 넘게 지켜보는 중",
        "3호 펀드 마무리 단계, 내년 상반기 AI 기반 B2B 소프트웨어 집중",
        "주말 한강 러닝 크루 운영, 내추럴 와인 애호가",
      ],
      lastMeeting:
        "약 2주 전 광화문에서 커피 미팅. 9월 KPI를 좋게 봤고, AI 에이전트 창업자를 소개해 달라고 해서 딥로직스 김도현 대표를 연결해 드리기로 했습니다.",
      openThreads: [
        "10월 월간 KPI 리포트를 아직 보내지 않았습니다. 미팅 전에 보내 두는 것이 좋습니다.",
        "김도현 대표 소개 메일이 아직입니다. 오늘 진행 상황을 먼저 말씀드리세요.",
        "3호 펀드 결성이 끝났는지 물어볼 만합니다.",
      ],
      talkingPoints: [
        "3호 펀드 결성은 잘 마무리되셨나요? 첫 투자처는 어떤 분야를 보세요?",
        "10월 지표에서 리텐션이 개선된 부분을 먼저 공유하기",
        "따님 초등학교 생활은 어떤지 가볍게 묻기",
        "요즘도 주말 러닝 하시는지, 연말 하프 마라톤 계획이 있는지",
      ],
    },
  },
  {
    name: "김도현",
    company: "딥로직스",
    title: "대표",
    industry: "AI·소프트웨어",
    phone: "010-0288-1934",
    email: "dohyun@deeplogix.example",
    firstMetPlace: "강남 AI 스타트업 네트워킹",
    relationshipTypes: ["partner", "peer"],
    tags: ["AI 에이전트", "개발자 출신", "등산", "스페셜티 커피", "술 안 마심"],
    notes: [
      {
        daysAgo: 302,
        body: "강남 AI 네트워킹 행사. 딥로직스 대표, 원래 검색엔진 개발자. 기업용 AI 에이전트 만든다고. 술은 전혀 안 마셔서 행사 끝나고 같이 커피. 스페셜티 커피에 진심, 원두 직접 볶는다고 함.",
        summary: "AI 네트워킹 행사에서 만남. 검색엔진 개발자 출신으로 기업용 AI 에이전트 회사를 운영. 술은 안 마시고 스페셜티 커피를 좋아함.",
      },
      {
        daysAgo: 150,
        body: "딥로직스 사무실 방문. 우리 고객 데이터 연동해서 영업 메모 자동 정리 기능 같이 만들어 보자는 제안. PoC 범위는 고객사 2곳. 다음 달 북한산 산행 같이 가자고 함.",
        summary: "영업 메모 자동 정리 기능을 함께 만드는 PoC를 제안받음(고객사 2곳 범위). 북한산 산행을 함께하기로 함.",
      },
      {
        daysAgo: 40,
        body: "북한산 산행 겸 미팅. PoC 결과 좋아서 정식 파트너십 논의. 시리즈A 준비 중이라 투자자 소개 원함 — 새벽인베스트먼트 정하윤 파트너 생각남. 계약서 초안은 우리가 먼저 보내기로.",
        summary: "PoC 결과가 좋아 정식 파트너십을 논의. 시리즈A를 준비 중이라 투자자 소개를 원함. 파트너십 계약서 초안은 우리가 먼저 보내기로 함.",
      },
    ],
    followUps: [
      { text: "PoC 대상 고객사 2곳 확정해서 공유", done: true, fromNote: 1 },
      { text: "파트너십 계약서 초안 보내기", fromNote: 2 },
      { text: "새벽인베스트먼트 정하윤 파트너에게 소개하기", fromNote: 2 },
    ],
    summary:
      "딥로직스 대표로 검색엔진 개발자 출신이며 기업용 AI 에이전트를 만든다. 함께 진행한 영업 메모 자동 정리 PoC가 성공해 정식 파트너십을 논의 중이고, 시리즈A를 준비하며 투자자 소개를 원한다. 술은 마시지 않고 스페셜티 커피와 등산을 좋아한다.",
    briefing: {
      keyFacts: [
        "딥로직스 대표, 검색엔진 개발자 출신으로 기업용 AI 에이전트를 만듦",
        "우리와 영업 메모 자동 정리 PoC를 성공적으로 마치고 정식 파트너십 논의 중",
        "시리즈A 준비 중, 투자자 소개를 원함",
        "술을 전혀 안 마심 — 저녁 자리보다 커피나 산행이 좋음",
      ],
      lastMeeting: "약 6주 전 북한산 산행 겸 미팅. PoC 결과를 바탕으로 정식 파트너십을 이야기했고, 계약서 초안은 우리가 먼저 보내기로 했습니다.",
      openThreads: [
        "파트너십 계약서 초안을 아직 보내지 않았습니다.",
        "정하윤 파트너(새벽인베스트먼트)가 마침 AI 에이전트 창업자를 찾고 있어 소개하면 양쪽 모두에게 좋습니다.",
      ],
      talkingPoints: [
        "시리즈A 일정과 목표 금액이 어떻게 되는지",
        "정하윤 파트너가 AI B2B를 집중해서 본다는 이야기 전하고 소개 동의 받기",
        "요즘 볶는 원두나 추천 카페 묻기",
      ],
    },
  },
  {
    name: "박서연",
    company: "한빛세미텍",
    title: "구매팀장",
    industry: "반도체·소재",
    phone: "010-0731-5520",
    email: "seoyeon.park@hanbit-semitech.example",
    firstMetPlace: "세미콘 코리아 전시회",
    relationshipTypes: ["customer"],
    tags: ["반도체", "공급망", "골프", "꼼꼼함", "일본 주재 경험"],
    cardDetails: "구매본부 전략구매팀\n경기도 화성시 (가상 주소)\n사무실 031-000-1234",
    notes: [
      {
        daysAgo: 410,
        body: "세미콘 코리아 부스에서 만남. 한빛세미텍 구매팀장, 오사카 주재 5년. 협력사 관리 시스템 교체 검토 중. 질문이 아주 꼼꼼함.",
        summary: "세미콘 코리아에서 만남. 오사카 주재 5년 경험의 구매팀장으로 협력사 관리 시스템 교체를 검토 중.",
      },
      {
        daysAgo: 200,
        body: "화성 본사 미팅. 우리 솔루션 데모. 일본 협력사용 다국어 지원이 필수 조건. 견적 요청. 주말마다 골프, 최근 싱글 쳤다고 자랑.",
        summary: "본사에서 데모 진행. 일본 협력사용 다국어 지원이 필수 조건이며 견적을 요청받음. 골프 실력이 상당함.",
      },
      {
        daysAgo: 55,
        body: "견적 2차 협상. 3년 계약이면 15% 할인 요청. 연말까지 내부 결재 올리겠다고. 다국어는 일본어 우선, 중국어는 내년.",
        summary: "3년 계약 시 15% 할인을 요청. 연말까지 내부 결재를 올릴 예정이며 다국어는 일본어 우선.",
      },
    ],
    followUps: [
      { text: "3년 계약 기준 수정 견적서 보내기 (15% 할인안 검토)", fromNote: 2 },
      { text: "일본어 지원 일정표 공유", fromNote: 2 },
    ],
    briefing: {
      keyFacts: [
        "한빛세미텍 전략구매팀장, 협력사 관리 시스템 교체 건의 결정권자",
        "오사카 주재 5년 — 일본 협력사 지원(일본어)이 필수 조건",
        "질문이 꼼꼼함: 숫자와 일정 근거를 자료로 준비해 가야 함",
        "골프 실력자(최근 싱글), 주말마다 라운딩",
      ],
      lastMeeting:
        "약 두 달 전 2차 견적 협상. 3년 계약이면 15% 할인을 요청했고, 연말까지 내부 결재를 올리겠다고 했습니다. 다국어는 일본어 먼저, 중국어는 내년입니다.",
      openThreads: [
        "3년 계약 기준 수정 견적서(15% 할인안)를 아직 보내지 않았습니다.",
        "일본어 지원 일정표를 공유하기로 했습니다.",
        "연말 결재가 어디까지 진행됐는지 확인이 필요합니다.",
      ],
      talkingPoints: [
        "내부 결재 진행 상황과 남은 승인 단계 묻기",
        "일본 협력사 몇 곳부터 먼저 쓰게 될지 확인하기",
        "중국어 지원이 내년 몇 분기에 필요한지 묻기",
        "최근 라운딩 소식 가볍게 묻기",
      ],
    },
    summary:
      "한빛세미텍 전략구매팀장으로 오사카 주재 경험이 있어 일본 협력사 관리에 밝다. 협력사 관리 시스템 교체를 검토하며 우리 솔루션 도입을 협상 중이고, 3년 계약 15% 할인과 일본어 지원을 조건으로 연말 결재를 목표로 한다. 질문이 꼼꼼하고 골프를 즐긴다.",
    pendingReview: {
      daysAgo: 3,
      body: "박서연 팀장 전화. 연말 결재 올라갔는데 구매본부장이 보안 심사 자료 요청. 다음 주 화요일까지 보안 인증서랑 데이터 보관 위치 문서 보내 달라고. 이번에 전략구매팀 팀장에서 구매본부 부본부장으로 승진했다고 함!",
      proposal: {
        summary: "연말 결재가 올라갔고, 구매본부장이 보안 심사 자료를 요청함. 다음 주 화요일까지 보안 인증서와 데이터 보관 위치 문서를 보내야 함. 구매본부 부본부장으로 승진함.",
        fieldChanges: [{ field: "title", value: "구매본부 부본부장", reason: "통화에서 부본부장으로 승진했다고 함" }],
        relationshipTypes: [],
        tags: ["승진"],
        followUps: ["다음 주 화요일까지 보안 인증서 보내기", "데이터 보관 위치 문서 보내기", "승진 축하 인사"],
      },
    },
  },
  {
    name: "이준호",
    company: "페이브릿지",
    title: "CTO",
    industry: "핀테크",
    phone: "010-0904-2276",
    email: "junho.lee@paybridge.example",
    firstMetPlace: "오픈소스 컨퍼런스",
    relationshipTypes: ["peer", "partner"],
    tags: ["핀테크", "오픈소스", "테니스", "위스키"],
    notes: [
      {
        daysAgo: 380,
        body: "오픈소스 컨퍼런스 발표자. 페이브릿지 CTO, 결제 인프라를 오픈소스로 일부 공개. 발표 후 질문하다가 친해짐. 위스키 좋아함, 아일라 계열.",
        summary: "오픈소스 컨퍼런스 발표 후 만남. 결제 인프라 일부를 오픈소스로 공개한 CTO. 아일라 위스키를 좋아함.",
      },
      {
        daysAgo: 90,
        body: "을지로 바에서 저녁. 우리 결제 연동 기술 자문 부탁했더니 흔쾌히. 개발 채용이 너무 어렵다고 고민. 주말 테니스 같이 치자고 함.",
        summary: "결제 연동 기술 자문을 흔쾌히 수락. 개발자 채용 어려움을 고민 중. 테니스를 함께 치기로 함.",
      },
    ],
    followUps: [
      { text: "결제 연동 기술 질문 목록 정리해서 보내기", fromNote: 1 },
      { text: "주말 테니스 일정 잡기", fromNote: 1 },
    ],
    summary:
      "페이브릿지 CTO로 결제 인프라 일부를 오픈소스로 공개했다. 우리 결제 연동에 기술 자문을 해 주기로 했으며 개발자 채용에 고민이 많다. 테니스와 아일라 위스키를 즐긴다.",
  },
  {
    name: "최민지",
    company: "메디온랩",
    title: "사업개발 이사",
    industry: "헬스케어·바이오",
    phone: "010-0513-8842",
    email: "minji.choi@medionlab.example",
    firstMetPlace: "디지털헬스 포럼",
    relationshipTypes: ["partner"],
    tags: ["디지털 헬스", "병원 영업", "클래식 음악", "요가", "아이 둘"],
    notes: [
      {
        daysAgo: 260,
        body: "디지털헬스 포럼 네트워킹. 메디온랩 사업개발 이사, 병원 대상 원격 모니터링. 병원 영업 네트워크가 강함. 아이 둘 키우는 워킹맘.",
        summary: "디지털헬스 포럼에서 만남. 병원 대상 원격 모니터링 회사의 사업개발 이사로 병원 영업 네트워크가 강함.",
      },
      {
        daysAgo: 70,
        body: "예술의전당 근처 점심. 병원 영업팀이 고객 미팅 기록 관리를 못 한다고, 우리 툴 소개해 달라고. 조성진 리사이틀 다녀왔다고 클래식 이야기 한참.",
        summary: "병원 영업팀의 고객 미팅 기록 관리 문제로 우리 툴 소개를 요청. 클래식 음악 이야기를 나눔.",
      },
    ],
    followUps: [{ text: "병원 영업팀용 데모 일정 잡기", fromNote: 1 }],
    summary:
      "메디온랩 사업개발 이사로 병원 대상 원격 모니터링 사업을 하며 병원 영업 네트워크가 강하다. 자사 영업팀의 고객 미팅 기록 관리를 위해 우리 툴 도입에 관심을 보였다. 클래식 음악과 요가를 좋아하고 아이 둘을 키운다.",
  },
  {
    name: "한상우",
    company: "대성정밀",
    title: "대표이사",
    industry: "제조",
    phone: "010-0627-3301",
    email: "sangwoo.han@daesung-precision.example",
    firstMetPlace: "창원 제조혁신 세미나",
    relationshipTypes: ["customer"],
    tags: ["제조", "2세 경영", "골프", "낚시", "디지털 전환"],
    notes: [
      {
        daysAgo: 330,
        body: "창원 제조혁신 세미나. 대성정밀 2세 대표, 아버지 회사 물려받고 디지털 전환 추진 중. 영업 담당이 바뀌면 거래처 히스토리가 다 사라진다고 하소연.",
        summary: "창원 세미나에서 만남. 디지털 전환을 추진하는 2세 대표로 영업 담당 교체 시 거래처 히스토리가 사라지는 문제를 겪음.",
      },
      {
        daysAgo: 30,
        body: "창원 공장 방문. 영업팀 5명 시범 도입하기로. 거제 바다낚시 좋아함, 다음에 같이 가자고. 내년 해외 바이어 늘릴 계획.",
        summary: "영업팀 5명 시범 도입을 결정. 내년 해외 바이어를 늘릴 계획. 바다낚시를 함께 가자고 함.",
      },
    ],
    followUps: [
      { text: "시범 도입 계정 5개 세팅", done: true, fromNote: 1 },
      { text: "2주 후 시범 사용 피드백 전화", fromNote: 1 },
    ],
    briefing: {
      keyFacts: [
        "대성정밀 2세 대표, 아버지 회사를 물려받아 디지털 전환 추진 중",
        "영업 담당이 바뀌면 거래처 히스토리가 사라지는 문제가 도입 이유",
        "영업팀 5명이 우리 툴을 시범 사용 중",
        "골프와 거제 바다낚시를 좋아하고 술자리를 즐김",
      ],
      lastMeeting:
        "약 한 달 전 창원 공장 방문. 영업팀 5명 시범 도입을 결정했고, 내년에 해외 바이어를 늘릴 계획이라고 했습니다.",
      openThreads: [
        "시범 사용 2주 후 피드백 전화를 약속했습니다 — 아직 하지 않았습니다.",
        "바다낚시를 같이 가자는 제안에 답하지 않았습니다.",
      ],
      talkingPoints: [
        "시범 사용 중 영업팀이 가장 많이 쓴 기능과 불편한 점",
        "전사 도입 시 필요한 계정 수와 시점",
        "내년 해외 바이어 확대에 다국어 기록이 필요한지",
        "낚시 일정 잡아 보기",
      ],
    },
    summary:
      "대성정밀 2세 대표로 디지털 전환을 추진 중이다. 영업 담당이 바뀌면 거래처 히스토리가 사라지는 문제 때문에 우리 툴을 영업팀 5명에 시범 도입했고, 내년 해외 바이어 확대를 계획하고 있다. 골프와 바다낚시를 좋아한다.",
  },
  {
    name: "윤지아",
    company: "미래산업정책연구소",
    title: "연구위원",
    industry: "공공·정책",
    phone: "010-0349-6610",
    email: "jia.yoon@future-policy.example",
    firstMetPlace: "AI 규제 정책 토론회",
    relationshipTypes: ["other"],
    tags: ["데이터 정책", "AI 규제", "독서 모임"],
    notes: [
      {
        daysAgo: 190,
        body: "AI 규제 토론회 패널. 미래산업정책연구소 연구위원, 개인정보와 AI 학습 데이터 정책 연구. 스타트업 현장 사례가 부족하다고 인터뷰 요청.",
        summary: "AI 규제 토론회에서 만남. 개인정보와 AI 학습 데이터 정책을 연구하며 스타트업 현장 사례 인터뷰를 요청함.",
      },
      {
        daysAgo: 60,
        body: "연구소에서 인터뷰. 고객 메모 같은 비정형 개인정보를 AI로 처리할 때 가이드라인 초안 작업 중. 월 1회 독서 모임 운영, 다음 책 '데이터 경제' 초대해 줌.",
        summary: "비정형 개인정보의 AI 처리 가이드라인 초안을 작업 중. 월 1회 독서 모임에 초대받음.",
      },
    ],
    followUps: [{ text: "가이드라인 초안 나오면 의견 보내기", fromNote: 1 }],
    summary:
      "미래산업정책연구소 연구위원으로 개인정보와 AI 학습 데이터 정책을 연구한다. 비정형 개인정보를 AI로 처리할 때의 가이드라인 초안을 만들고 있어 스타트업 현장 의견을 구한다. 월 1회 독서 모임을 운영한다.",
  },
  {
    name: "오태경",
    company: "온길벤처스",
    title: "심사역",
    industry: "벤처캐피털",
    phone: "010-0861-4407",
    email: "taekyung.oh@ongil-ventures.example",
    firstMetPlace: "반도체 스타트업 데모데이",
    relationshipTypes: ["investor"],
    tags: ["벤처캐피털", "반도체", "마라톤", "실리콘밸리 경험"],
    notes: [
      {
        daysAgo: 160,
        body: "반도체 스타트업 데모데이 심사위원. 온길벤처스 심사역, 실리콘밸리 팹리스 엔지니어 출신. 우리 분야는 아니지만 반도체 고객사 레퍼런스 궁금해함. 춘천 마라톤 완주.",
        summary: "데모데이에서 만남. 실리콘밸리 팹리스 엔지니어 출신 심사역으로 반도체 고객사 레퍼런스에 관심. 마라톤을 완주함.",
      },
      {
        daysAgo: 25,
        body: "판교 점심. 포트폴리오 반도체 장비사들이 고객 관리 툴을 찾는다고, 우리 소개해도 되냐고. 한빛세미텍 레퍼런스 이야기에 관심 많음.",
        summary: "포트폴리오 반도체 장비사들에 우리 툴을 소개하고 싶다고 함. 한빛세미텍 레퍼런스에 관심이 많음.",
      },
    ],
    followUps: [{ text: "반도체 고객사 레퍼런스 자료 보내기", fromNote: 1 }],
    summary:
      "온길벤처스 심사역으로 실리콘밸리 팹리스 엔지니어 출신이다. 반도체 분야 포트폴리오사에 우리 툴을 소개하고 싶어 하며 한빛세미텍 같은 반도체 고객 레퍼런스에 관심이 많다. 마라톤을 즐긴다.",
  },
];

// ---------------------------------------------------------------------------------------
// Building blocks for generated people
// ---------------------------------------------------------------------------------------

export type IndustrySpec = {
  name: string;
  companies: { name: string; domain: string }[];
  titles: string[];
  types: RelationshipType[];
  tags: string[];
  /** Business topics: [what was discussed in the memo, short summary phrase]. */
  topics: [string, string][];
  groupReason: string;
};

export const INDUSTRIES: IndustrySpec[] = [
  {
    name: "반도체·소재",
    companies: [
      { name: "누리소재", domain: "nuri-materials" },
      { name: "에이치엠머티리얼즈", domain: "hm-materials" },
      { name: "한빛세미텍", domain: "hanbit-semitech" },
    ],
    titles: ["구매팀장", "기술영업 부장", "생산기술 책임", "전략기획 상무"],
    types: ["customer", "partner"],
    tags: ["반도체", "공급망"],
    topics: [
      ["차세대 패키징 라인 증설 계획을 들음", "패키징 라인 증설 계획"],
      ["일본 소재 의존도를 낮추려고 공급처 다변화 중이라고 함", "공급처 다변화"],
      ["협력사 품질 데이터 관리가 엑셀이라 힘들다고 함", "협력사 품질 데이터 관리 고민"],
    ],
    groupReason: "반도체 소재·장비와 구매를 다루는 사람들로, 공급망과 협력사 관리 이야기를 나눌 수 있습니다.",
  },
  {
    name: "핀테크",
    companies: [
      { name: "페이브릿지", domain: "paybridge" },
      { name: "모아핀", domain: "moafin" },
      { name: "코인로그랩", domain: "coinloglab" },
    ],
    titles: ["CTO", "사업개발 리드", "리스크 팀장", "프로덕트 매니저"],
    types: ["partner", "peer"],
    tags: ["핀테크", "결제"],
    topics: [
      ["마이데이터 사업 확장 이야기를 나눔", "마이데이터 사업 확장"],
      ["B2B 정산 자동화 제품을 새로 낸다고 함", "B2B 정산 자동화 신제품"],
      ["금융당국 규제 샌드박스 신청 준비 중", "규제 샌드박스 준비"],
    ],
    groupReason: "결제·정산·금융 데이터를 다루는 핀테크 쪽 사람들입니다.",
  },
  {
    name: "벤처캐피털",
    companies: [
      { name: "새벽인베스트먼트", domain: "saebyeok-invest" },
      { name: "온길벤처스", domain: "ongil-ventures" },
      { name: "청람파트너스", domain: "cheongram-partners" },
    ],
    titles: ["심사역", "수석심사역", "파트너", "투자본부장"],
    types: ["investor"],
    tags: ["벤처캐피털", "시리즈A"],
    topics: [
      ["요즘 시리즈A 밸류에이션이 보수적이라는 이야기를 들음", "보수적인 시리즈A 시장"],
      ["포트폴리오사 영업 조직 고민을 들음", "포트폴리오사 영업 조직 고민"],
      ["내년에 버티컬 SaaS를 더 본다고 함", "버티컬 SaaS 투자 관심"],
    ],
    groupReason: "투자를 검토하거나 소개해 줄 수 있는 벤처캐피털 사람들입니다.",
  },
  {
    name: "헬스케어·바이오",
    companies: [
      { name: "메디온랩", domain: "medionlab" },
      { name: "셀바이오텍", domain: "cellbiotech" },
      { name: "케어링크", domain: "carelink" },
    ],
    titles: ["사업개발 이사", "임상 운영 팀장", "대표", "마케팅 상무"],
    types: ["partner", "customer"],
    tags: ["디지털 헬스", "병원 영업"],
    topics: [
      ["병원 영업팀 고객 관리 방식을 개선하고 싶다고 함", "병원 영업 고객 관리 개선"],
      ["임상시험 협력 병원을 늘리고 있다고 함", "임상 협력 병원 확대"],
      ["원격 모니터링 수가 적용 이야기를 나눔", "원격 모니터링 수가"],
    ],
    groupReason: "병원·바이오 쪽에서 일하는 사람들로, 의료 영업과 디지털 헬스 이야기를 나눌 수 있습니다.",
  },
  {
    name: "커머스·리테일",
    companies: [
      { name: "마켓하루", domain: "marketharu" },
      { name: "오늘장보기", domain: "oneuljang" },
    ],
    titles: ["MD 팀장", "CX 리드", "운영본부장", "제휴 매니저"],
    types: ["customer", "peer"],
    tags: ["이커머스", "브랜드 제휴"],
    topics: [
      ["입점 브랜드 담당자 관리가 어렵다고 함", "입점 브랜드 관리 고민"],
      ["새벽배송 지역을 넓힌다고 함", "새벽배송 지역 확대"],
      ["리텐션 마케팅 이야기를 나눔", "리텐션 마케팅"],
    ],
    groupReason: "이커머스·리테일 업계 사람들로, 브랜드 제휴와 고객 경험 이야기를 나눌 수 있습니다.",
  },
  {
    name: "AI·소프트웨어",
    companies: [
      { name: "딥로직스", domain: "deeplogix" },
      { name: "노바에이아이", domain: "nova-ai" },
      { name: "코드브릭", domain: "codebrick" },
    ],
    titles: ["대표", "CTO", "ML 엔지니어", "솔루션 아키텍트"],
    types: ["partner", "peer"],
    tags: ["AI", "SaaS"],
    topics: [
      ["사내 문서 검색에 LLM을 붙이는 프로젝트 이야기를 나눔", "LLM 사내 문서 검색"],
      ["GPU 비용 때문에 모델 경량화를 고민 중", "모델 경량화 고민"],
      ["기업 고객 보안 심사 통과 노하우를 공유함", "기업 보안 심사 노하우"],
    ],
    groupReason: "AI와 소프트웨어를 만드는 사람들로, 기술 협업이나 자문을 구할 수 있습니다.",
  },
  {
    name: "모빌리티",
    companies: [
      { name: "타고랩", domain: "tagolab" },
      { name: "이음모빌리티", domain: "ieum-mobility" },
    ],
    titles: ["사업전략 팀장", "운영 매니저", "대표"],
    types: ["peer", "partner"],
    tags: ["모빌리티"],
    topics: [
      ["지자체 수요응답형 버스 사업을 따냈다고 함", "지자체 수요응답형 버스 사업"],
      ["기사 파트너 관리 시스템을 바꾸는 중", "기사 파트너 관리 개선"],
    ],
    groupReason: "모빌리티 업계 사람들로, 지자체 사업과 운영 이야기를 나눌 수 있습니다.",
  },
  {
    name: "콘텐츠·미디어",
    companies: [
      { name: "스토리온", domain: "storyon" },
      { name: "웨이브스튜디오", domain: "wave-studio" },
    ],
    titles: ["PD", "브랜디드 콘텐츠 팀장", "편집장"],
    types: ["peer", "other"],
    tags: ["콘텐츠", "브랜딩"],
    topics: [
      ["창업자 인터뷰 시리즈를 기획 중이라고 함", "창업자 인터뷰 기획"],
      ["유튜브 채널 B2B 광고 단가 이야기를 나눔", "B2B 광고 단가"],
    ],
    groupReason: "콘텐츠와 미디어 쪽 사람들로, 홍보나 브랜딩을 함께 고민할 수 있습니다.",
  },
  {
    name: "공공·정책",
    companies: [
      { name: "미래산업정책연구소", domain: "future-policy" },
      { name: "창업진흥재단", domain: "startup-foundation" },
    ],
    titles: ["연구위원", "선임연구원", "사업 PM"],
    types: ["other"],
    tags: ["정책", "지원사업"],
    topics: [
      ["내년 창업 지원사업 방향을 들음", "내년 창업 지원사업 방향"],
      ["데이터 규제 개선 과제를 모으고 있다고 함", "데이터 규제 개선 과제"],
    ],
    groupReason: "공공기관·정책 연구 쪽 사람들로, 지원사업과 규제 정보를 얻을 수 있습니다.",
  },
  {
    name: "제조",
    companies: [
      { name: "대성정밀", domain: "daesung-precision" },
      { name: "광명기계", domain: "gwangmyeong-machinery" },
      { name: "우진플라텍", domain: "woojin-platec" },
    ],
    titles: ["대표이사", "영업본부장", "공장장", "해외영업 팀장"],
    types: ["customer"],
    tags: ["제조", "디지털 전환"],
    topics: [
      ["영업 담당이 바뀔 때 거래처 히스토리가 사라진다고 함", "거래처 히스토리 유실 문제"],
      ["해외 바이어를 늘리려고 전시회를 준비 중", "해외 전시회 준비"],
      ["스마트공장 지원사업에 선정됐다고 함", "스마트공장 지원사업 선정"],
    ],
    groupReason: "제조업체 경영진과 영업 책임자들로, 디지털 전환을 고민하는 잠재 고객입니다.",
  },
  {
    name: "법률·회계",
    companies: [
      { name: "율현법률사무소", domain: "yulhyun-law" },
      { name: "새길회계법인", domain: "saegil-accounting" },
    ],
    titles: ["변호사", "파트너 변호사", "회계사", "세무 파트너"],
    types: ["partner", "other"],
    tags: ["법률 자문", "투자 계약"],
    topics: [
      ["투자 계약서 주요 조항 이야기를 나눔", "투자 계약 조항"],
      ["스톡옵션 세금 처리 이야기를 들음", "스톡옵션 세금 처리"],
    ],
    groupReason: "법률·회계 전문가들로, 계약이나 세무 문제를 물어볼 수 있습니다.",
  },
  {
    name: "부동산·공간",
    companies: [
      { name: "도시공간개발", domain: "urban-space" },
      { name: "오피스온", domain: "office-on" },
    ],
    titles: ["개발사업 팀장", "임대 마케팅 리드"],
    types: ["peer", "other"],
    tags: ["공유오피스"],
    topics: [
      ["판교 공유오피스 공실 이야기를 들음", "공유오피스 공실 현황"],
      ["스타트업 전용 층을 만든다고 함", "스타트업 전용 층 기획"],
    ],
    groupReason: "부동산·공간 업계 사람들로, 사무실 이전이나 공간 제휴를 상의할 수 있습니다.",
  },
];

/** Interest tags with a memo sentence, a summary phrase, and why people share it. */
export const INTERESTS: { tag: string; memo: string; phrase: string; reason: string }[] = [
  { tag: "골프", memo: "주말마다 골프 친다고, 다음에 라운딩 같이 가자고 함", phrase: "골프를 즐김", reason: "주말 골프를 즐기는 사람들입니다. 라운딩으로 관계를 다지기 좋습니다." },
  { tag: "등산", memo: "등산 동호회 활동 중, 지난달 지리산 종주했다고", phrase: "등산을 좋아함", reason: "등산을 즐기는 사람들입니다." },
  { tag: "와인", memo: "와인 좋아해서 요즘 마시는 와인 추천해 줌", phrase: "와인 애호가", reason: "와인을 좋아하는 사람들로, 와인 모임을 꾸려도 좋습니다." },
  { tag: "러닝", memo: "아침마다 5km 달린다고, 러닝 크루 같이 하자고 함", phrase: "아침 러닝을 함", reason: "러닝·마라톤을 즐기는 사람들입니다." },
  { tag: "테니스", memo: "테니스 레슨 받는 중이라고, 주말 복식 멤버 구한다고 함", phrase: "테니스를 침", reason: "테니스를 치는 사람들입니다." },
  { tag: "클래식 음악", memo: "클래식 공연 자주 간다고, 다음 시즌 패키지 끊었다고 함", phrase: "클래식 공연을 즐김", reason: "클래식 음악을 좋아하는 사람들입니다." },
  { tag: "위스키", memo: "위스키 모임 나간다고, 싱글몰트 이야기 한참 함", phrase: "위스키를 좋아함", reason: "위스키를 즐기는 사람들입니다." },
  { tag: "낚시", memo: "바다낚시 좋아해서 주말에 자주 간다고 함", phrase: "낚시를 즐김", reason: "낚시를 좋아하는 사람들입니다." },
  { tag: "독서 모임", memo: "독서 모임 하고 있다고, 요즘 읽는 책 추천해 줌", phrase: "독서 모임을 함", reason: "독서 모임을 하는 사람들로, 책 이야기로 가까워지기 좋습니다." },
  { tag: "스페셜티 커피", memo: "커피를 좋아해서 근처 로스터리 추천해 줌", phrase: "커피를 좋아함", reason: "커피를 좋아하는 사람들입니다." },
  { tag: "야구", memo: "야구 시즌권 있다고, 다음에 같이 직관 가자고 함", phrase: "야구 팬", reason: "야구 팬들로, 직관 약속을 잡기 좋습니다." },
  { tag: "사진", memo: "필름 카메라로 사진 찍는 취미가 있다고", phrase: "사진이 취미", reason: "사진을 취미로 하는 사람들입니다." },
];

export const TRAITS: { tag: string; memo: string; phrase: string }[] = [
  { tag: "술 안 마심", memo: "술은 안 마신다고 해서 다음엔 점심이나 커피로", phrase: "술은 마시지 않는다" },
  { tag: "아침형 인간", memo: "아침 7시 미팅도 괜찮다고, 아침형", phrase: "이른 아침 미팅을 선호한다" },
  { tag: "아이 둘", memo: "아이 둘 키우느라 저녁 약속은 어렵다고", phrase: "아이 둘을 키워 저녁 약속은 어렵다" },
  { tag: "반려견", memo: "반려견 사진 보여 줌, 이름이 콩이", phrase: "반려견 콩이를 키운다" },
  { tag: "MBA", memo: "작년에 야간 MBA 마쳤다고", phrase: "작년에 야간 MBA를 마쳤다" },
  { tag: "해외 경험", memo: "싱가포르에서 5년 일하다 돌아왔다고", phrase: "싱가포르에서 5년 일한 경험이 있다" },
  { tag: "직설적", memo: "말이 직설적인 편, 결론부터 말하는 걸 좋아함", phrase: "결론부터 말하는 직설적인 스타일이다" },
  { tag: "꼼꼼함", memo: "질문이 아주 꼼꼼함, 자료 미리 준비해 가야 함", phrase: "꼼꼼해서 자료를 미리 준비해 가는 게 좋다" },
];

/** How a follow-up meeting happened (the memo's first sentence). */
export const PLACES = [
  "판교 카페에서 커피",
  "역삼 사무실에서 미팅",
  "광화문에서 점심",
  "성수 카페에서 미팅",
  "여의도에서 저녁",
  "업계 컨퍼런스에서 다시 만남",
  "화상 미팅",
  "강남 스타트업 행사에서 다시 만남",
  "을지로에서 저녁",
  "상대 회사 사무실 방문",
];

/** Promise sentences in a memo and the follow-up they produce. */
export const PROMISES: [string, string][] = [
  ["다음 주까지 회사 소개서 보내 드리기로 함", "회사 소개서 보내기"],
  ["데모 일정 잡기로 함", "데모 일정 잡기"],
  ["견적서 요청받음", "견적서 보내기"],
  ["관련 업계 담당자 소개해 달라고 함", "업계 담당자 소개해 드리기"],
  ["레퍼런스 자료 공유하기로 함", "레퍼런스 자료 공유"],
  ["다음 달에 점심 한 번 더 하기로 함", "다음 달 점심 약속 잡기"],
  ["보도자료 나오면 공유해 달라고 함", "보도자료 공유하기"],
];

export const SURNAMES = ["김", "이", "박", "최", "정", "강", "조", "윤", "장", "임", "한", "오", "서", "신", "권", "황", "안", "송", "류", "홍"];
export const GIVEN_NAMES = [
  "민준", "서준", "예준", "도윤", "시우", "주원", "하준", "지호", "준서", "현우",
  "지훈", "건우", "우진", "선우", "유준", "정우", "승현", "동현", "재원", "태윤",
  "서연", "서윤", "지우", "하은", "민서", "하린", "지아", "수아", "윤서", "채원",
  "지민", "다은", "예린", "수빈", "소율", "유나", "가은", "나연", "은서", "혜원",
];
export const SURNAME_ROMAN: Record<string, string> = {
  김: "kim", 이: "lee", 박: "park", 최: "choi", 정: "jung", 강: "kang", 조: "cho", 윤: "yoon", 장: "jang", 임: "lim",
  한: "han", 오: "oh", 서: "seo", 신: "shin", 권: "kwon", 황: "hwang", 안: "ahn", 송: "song", 류: "ryu", 홍: "hong",
};

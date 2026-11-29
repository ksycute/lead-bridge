// Demo content for scripts/seed-demo.ts. The app's user is the CEO of an IB
// (investment banking) news outlet who meets CFOs and IR heads of KOSPI-listed
// companies, conglomerate strategy executives, IB bankers, PE partners, lawyers
// and regulators.
//
// Company and institution names are real; every PERSON, every quote and every
// deal detail is made up for the demo. No figures (prices, amounts) are used.
// Phones use 010-0xxx-xxxx (never assigned) and emails the reserved .example
// domain. The app shows a "demo data, not facts" banner on every screen when
// this database is loaded (settings key `demo`).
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
// Showcase people: hand-written, with stories that connect to each other
// ---------------------------------------------------------------------------------------

export const SHOWCASE: DemoPerson[] = [
  {
    name: "최서진",
    company: "미래에셋증권",
    title: "ECM본부장",
    industry: "증권·IB",
    phone: "010-0412-7781",
    email: "seojin.choi@miraeasset-demo.example",
    firstMetPlace: "IB 리그테이블 시상식",
    relationshipTypes: ["partner"],
    tags: ["ECM", "IPO", "와인", "러닝", "숫자에 강함"],
    cardDetails: "IB부문 ECM본부\n서울 중구 (가상 주소)",
    notes: [
      {
        daysAgo: 245,
        body: "리그테이블 시상식 끝나고 인사. 미래에셋증권 ECM본부장. 올해 IPO 주관 실적 이야기 하다가 '기자들이 공모가 산정 구조를 너무 모른다'고 해서 우리 매체에 기고 제안. 주말 한강 러닝, 와인 좋아함.",
        summary: "리그테이블 시상식에서 처음 인사. ECM 업무 이해를 돕는 기고를 제안했더니 긍정적. 러닝과 와인을 즐김.",
      },
      {
        daysAgo: 120,
        body: "여의도 점심. 하반기 IPO 시장 분위기 — 대어급은 내년 상반기로 미루는 분위기라고. 공모주 수요예측 제도 개선에 대한 업계 의견 정리해 주겠다고 함. 기고 1편 초안 다음 달에.",
        summary: "대형 IPO가 내년 상반기로 밀리는 분위기라고 함. 수요예측 제도 개선에 대한 업계 의견을 정리해 주기로 하고, 기고 초안을 다음 달에 받기로 함.",
      },
      {
        daysAgo: 14,
        body: "광화문 커피. 내년 상반기 IPO 파이프라인 중 2차전지 소재사 한 곳이 가장 클 거라고(회사명은 비공개 요청). 우리 신년 IB 포럼 패널로 나와 줄 수 있다고. SK이노베이션 재무 쪽 사람 소개해 줄 수 있냐고 물어봄 — 박재원 실장 생각남.",
        summary: "내년 상반기 IPO 파이프라인 중 2차전지 소재사가 최대어가 될 것이라고 함(회사명 비공개 요청). 신년 IB 포럼 패널 참석에 긍정적. SK이노베이션 재무 담당자 소개를 요청함.",
      },
    ],
    followUps: [
      { text: "기고 1편 초안 받아 편집국에 넘기기", done: true, fromNote: 1 },
      { text: "신년 IB 포럼 패널 공식 초청장 보내기", fromNote: 2 },
      { text: "SK이노베이션 박재원 실장 소개하기", fromNote: 2 },
      { text: "비공개 요청한 IPO 파이프라인 내용은 기사화하지 말 것 (편집국 공유)", fromNote: 2 },
    ],
    summary:
      "미래에셋증권 ECM본부장으로 IPO·유상증자 주관 실무를 총괄한다. 우리 매체에 ECM 기고를 하고 있고, 내년 상반기 대형 IPO 파이프라인과 수요예측 제도에 대해 업계 시각을 들려주는 핵심 취재원이다. 신년 IB 포럼 패널 참석에 긍정적이다. 숫자에 강하고 러닝과 와인을 즐긴다.",
    briefing: {
      keyFacts: [
        "미래에셋증권 ECM본부장 — IPO·유상증자 주관의 핵심 의사결정자",
        "우리 매체 기고자: 1편 게재 완료, 수요예측 제도 개선 의견도 정리해 주기로 함",
        "내년 상반기 최대 IPO 후보(2차전지 소재사)를 귀띔 — 비공개 요청, 기사화 금지",
        "주말 한강 러닝, 와인 애호가",
      ],
      lastMeeting:
        "약 2주 전 광화문 커피. 신년 IB 포럼 패널 참석에 긍정적이었고, SK이노베이션 재무 담당자를 소개해 달라고 요청했습니다.",
      openThreads: [
        "신년 IB 포럼 패널 공식 초청장을 아직 보내지 않았습니다.",
        "SK이노베이션 박재원 실장 소개가 남아 있습니다 — 박 실장도 내년 자금조달 계획을 고민 중이라 양쪽에 의미 있는 연결입니다.",
        "수요예측 제도 개선 의견 정리본을 받기로 했습니다.",
      ],
      talkingPoints: [
        "포럼 패널 주제를 'IPO 시장 정상화 조건'으로 제안해 보기",
        "수요예측 제도 개선 의견, 기고 2편으로 이어갈 수 있는지",
        "박재원 실장 소개 자리를 3자 오찬으로 잡을지 묻기",
        "연말 하프 마라톤 계획 가볍게 묻기",
      ],
    },
  },
  {
    name: "박재원",
    company: "SK이노베이션",
    title: "재무실장",
    industry: "에너지·화학",
    phone: "010-0288-1934",
    email: "jaewon.park@skinnovation-demo.example",
    firstMetPlace: "신용평가사 크레딧 세미나",
    relationshipTypes: ["partner", "customer"],
    tags: ["회사채", "사업 재편", "등산", "술 안 마심"],
    notes: [
      {
        daysAgo: 300,
        body: "크레딧 세미나 휴식 시간에 명함 교환. SK이노베이션 재무실장. 사업 재편 이후 재무구조 이야기는 조심스러워함. 술은 전혀 안 해서 다음엔 점심으로.",
        summary: "크레딧 세미나에서 처음 만남. 사업 재편 이후 재무구조 이야기에는 신중함. 술을 마시지 않음.",
      },
      {
        daysAgo: 150,
        body: "종로 점심. 내년 만기 도래 회사채 차환 방향 고민 중 — 공모채와 사모 병행 검토. 금리 하락 기대 있어서 시기를 저울질. 기사에 실명 인용은 피해 달라고 함. 북한산 자주 간다고.",
        summary: "내년 회사채 차환을 공모·사모 병행으로 검토하며 발행 시기를 저울질 중. 실명 인용은 피해 달라고 요청. 등산을 즐김.",
      },
      {
        daysAgo: 38,
        body: "회사 앞 커피. 계열 재편 마무리 단계, 내년 상반기 IR 데이 크게 할 계획. 우리 매체 후원·광고는 홍보실과 이야기해 보라고 연결해 주겠다고. ECM 쪽 시장 분위기를 증권사에서 직접 듣고 싶어함.",
        summary: "계열 재편이 마무리 단계이며 내년 상반기 대규모 IR 데이를 계획. 홍보실을 통한 후원·광고 논의를 연결해 주기로 함. 증권사 ECM의 시장 분위기를 직접 듣고 싶어 함.",
      },
    ],
    followUps: [
      { text: "실명 인용 금지 요청 — 편집국 공유", done: true, fromNote: 1 },
      { text: "홍보실 담당자 연락처 받으면 IR 데이 후원 제안서 보내기", fromNote: 2 },
      { text: "미래에셋증권 최서진 본부장과 3자 오찬 제안", fromNote: 2 },
    ],
    summary:
      "SK이노베이션 재무실장으로 사업 재편 이후 재무구조와 자금조달을 맡고 있다. 내년 회사채 차환을 공모·사모 병행으로 검토하며 시기를 보고 있고, 상반기에 대규모 IR 데이를 계획한다. 실명 인용을 꺼리며 술은 마시지 않고 등산을 즐긴다.",
    briefing: {
      keyFacts: [
        "SK이노베이션 재무실장 — 사업 재편 이후 재무구조·자금조달 담당",
        "실명 인용을 원하지 않음: 배경 설명(백그라운드) 취재원으로만 활용",
        "술을 전혀 안 마심 — 점심이나 커피로",
        "내년 상반기 대규모 IR 데이 계획, 홍보실 통해 후원 논의 가능",
      ],
      lastMeeting:
        "약 5주 전 회사 앞 커피. 계열 재편이 마무리 단계라며 IR 데이 계획을 이야기했고, 증권사 ECM의 시장 분위기를 직접 듣고 싶어 했습니다.",
      openThreads: [
        "IR 데이 후원 제안서 — 홍보실 연락처를 받은 뒤 보내기로 했습니다.",
        "미래에셋증권 최서진 본부장이 마침 SK이노베이션 재무 담당자를 소개받고 싶어 합니다. 3자 오찬을 제안하기 좋은 타이밍입니다.",
        "회사채 차환 시기를 어떻게 정했는지 확인해 볼 만합니다(인용 없이).",
      ],
      talkingPoints: [
        "최서진 본부장과의 3자 오찬 의향 묻기",
        "IR 데이 일정과 우리 매체가 도울 수 있는 부분(현장 취재, 후원)",
        "금리 전망이 차환 시기 판단에 어떤 영향을 주는지 — 배경 설명으로",
        "요즘도 북한산 다니시는지",
      ],
    },
  },
  {
    name: "이수아",
    company: "현대자동차",
    title: "IR담당 상무",
    industry: "자동차",
    phone: "010-0731-5520",
    email: "sua.lee@hyundai-demo.example",
    firstMetPlace: "기업 밸류업 정책 세미나",
    relationshipTypes: ["customer"],
    tags: ["밸류업", "주주환원", "골프", "꼼꼼함", "해외 IR 경험"],
    cardDetails: "IR팀\n서울 서초구 (가상 주소)",
    notes: [
      {
        daysAgo: 400,
        body: "밸류업 세미나 패널. 현대차 IR담당 상무, 런던·뉴욕 IR 경험 많음. 외국인 투자자들이 지배구조 질문을 제일 많이 한다고. 질문이 아주 꼼꼼함.",
        summary: "밸류업 세미나에서 만남. 해외 IR 경험이 많으며 외국인 투자자의 지배구조 질문이 가장 많다고 함. 꼼꼼한 스타일.",
      },
      {
        daysAgo: 200,
        body: "양재 사옥 미팅. 주주환원 정책 기사 방향 설명. 우리 매체 밸류업 시리즈 좋게 봤다고. 외국인 투자자 대상 영문 기사도 하면 좋겠다는 제안. 골프 싱글 수준.",
        summary: "밸류업 시리즈를 긍정적으로 평가. 외국인 투자자 대상 영문 기사를 제안함. 골프 실력이 뛰어남.",
      },
      {
        daysAgo: 52,
        body: "후원 2차 미팅. 내년 밸류업 포럼 메인 후원 검토하겠다고, 다만 연말 예산 확정 후. 영문 기사 샘플 보고 싶다고.",
        summary: "내년 밸류업 포럼 메인 후원을 연말 예산 확정 후 검토하기로 함. 영문 기사 샘플을 요청함.",
      },
    ],
    followUps: [
      { text: "밸류업 포럼 메인 후원 제안서(내년 버전) 보내기", fromNote: 2 },
      { text: "영문 기사 샘플 2편 보내기", fromNote: 2 },
    ],
    summary:
      "현대자동차 IR담당 상무로 런던·뉴욕 IR 경험이 풍부하다. 외국인 투자자 관점의 지배구조·주주환원에 관심이 많고, 우리 밸류업 시리즈를 높게 평가해 내년 밸류업 포럼 메인 후원을 연말 예산 확정 후 검토하기로 했다. 꼼꼼하고 골프를 즐긴다.",
    briefing: {
      keyFacts: [
        "현대자동차 IR담당 상무 — 외국인 투자자 소통 책임, 해외 IR 경험 풍부",
        "내년 밸류업 포럼 메인 후원 후보 (연말 예산 확정 후 결정)",
        "꼼꼼함: 제안서는 숫자와 일정 근거를 갖춰서",
        "골프 실력자, 주말 라운딩",
      ],
      lastMeeting: "약 두 달 전 후원 2차 미팅. 메인 후원은 연말 예산 확정 후 검토하기로 했고, 영문 기사 샘플을 요청했습니다.",
      openThreads: [
        "내년 버전 후원 제안서와 영문 기사 샘플 2편을 아직 보내지 않았습니다.",
        "연말 예산 확정 시점이 다가오므로 지금이 후속 연락 타이밍입니다.",
      ],
      talkingPoints: [
        "예산 확정 일정과 후원 결정 라인 확인",
        "영문 기사를 외국인 투자자 뉴스레터로 묶는 아이디어",
        "올해 주주환원 정책에 대한 해외 투자자 반응(배경 설명으로)",
        "최근 라운딩 이야기",
      ],
    },
    pendingReview: {
      daysAgo: 3,
      body: "이수아 상무 전화. 연말 인사에서 IR담당 상무에서 재경본부 전무로 승진. 밸류업 포럼 메인 후원 내부 결재 통과! 다음 주 수요일까지 후원 계약서 초안이랑 로고 노출 계획 보내 달라고. 축하 난 보내야겠다.",
      proposal: {
        summary: "연말 인사에서 재경본부 전무로 승진. 내년 밸류업 포럼 메인 후원 내부 결재가 통과됨. 다음 주 수요일까지 후원 계약서 초안과 로고 노출 계획을 보내야 함.",
        fieldChanges: [{ field: "title", value: "재경본부 전무", reason: "연말 인사에서 승진했다고 함" }],
        relationshipTypes: [],
        tags: ["포럼 메인 후원사"],
        followUps: ["다음 주 수요일까지 후원 계약서 초안 보내기", "로고 노출 계획 정리해 보내기", "승진 축하 난 보내기"],
      },
    },
  },
  {
    name: "강도윤",
    company: "MBK파트너스",
    title: "파트너",
    industry: "사모펀드",
    phone: "010-0904-2276",
    email: "doyoon.kang@mbk-demo.example",
    firstMetPlace: "PE 업계 송년회",
    relationshipTypes: ["partner"],
    tags: ["바이아웃", "엑시트", "테니스", "위스키"],
    notes: [
      {
        daysAgo: 380,
        body: "PE 송년회. MBK 파트너, 컨슈머·리테일 섹터 담당. 엑시트 환경이 어렵다는 이야기. 기사로는 절대 안 되고 배경 설명만. 아일라 위스키 좋아함.",
        summary: "PE 송년회에서 만남. 컨슈머·리테일 섹터 담당 파트너로 엑시트 환경의 어려움을 이야기함. 배경 설명만 가능. 위스키를 좋아함.",
      },
      {
        daysAgo: 95,
        body: "을지로 저녁. 내년에 포트폴리오 두 곳 매각 프로세스 시작 검토(사명은 말 안 함). 전략적 투자자 쪽 원매자 동향 궁금해함. 테니스 같이 치자고.",
        summary: "내년 포트폴리오 2곳 매각 프로세스 시작을 검토 중(사명 비공개). 전략적 투자자의 원매자 동향에 관심. 테니스를 함께 치기로 함.",
      },
    ],
    followUps: [
      { text: "배경 설명만 가능 — 인용 금지 (편집국 공유)", done: true, fromNote: 0 },
      { text: "주말 테니스 일정 잡기", fromNote: 1 },
      { text: "김앤장 정민서 변호사와 오찬 자리 만들기", fromNote: 1 },
    ],
    summary:
      "MBK파트너스 파트너로 컨슈머·리테일 섹터를 맡고 있다. 내년 포트폴리오 매각 프로세스를 검토하며 전략적 투자자 원매자 동향에 관심이 많다. 인용 없이 배경 설명만 해 주는 취재원이며 테니스와 아일라 위스키를 즐긴다.",
  },
  {
    name: "정민서",
    company: "김앤장 법률사무소",
    title: "M&A 파트너 변호사",
    industry: "법률·회계",
    phone: "010-0513-8842",
    email: "minseo.jung@kimchang-demo.example",
    firstMetPlace: "M&A 법률 컨퍼런스",
    relationshipTypes: ["partner"],
    tags: ["M&A", "공정거래", "클래식 음악", "요가"],
    notes: [
      {
        daysAgo: 260,
        body: "M&A 컨퍼런스 발표자. 김앤장 M&A 파트너. 기업결합 심사 기간이 길어지는 문제 발표. 우리 매체 독자 대상 해설 기고 가능하다고. 클래식 공연 자주 감.",
        summary: "M&A 컨퍼런스 발표 후 만남. 기업결합 심사 장기화 문제를 다룸. 해설 기고 가능하다고 함. 클래식 공연을 즐김.",
      },
      {
        daysAgo: 70,
        body: "예술의전당 근처 점심. 내년 대기업 계열사 재편 관련 자문 늘어날 것 같다고(구체 고객은 말 안 함). 해설 기고 주제를 '지주사 전환과 공정거래법'으로 잡자고.",
        summary: "내년 대기업 계열 재편 관련 자문이 늘어날 것으로 봄. 해설 기고 주제를 '지주사 전환과 공정거래법'으로 정함.",
      },
    ],
    followUps: [{ text: "해설 기고 '지주사 전환과 공정거래법' 일정 확정", fromNote: 1 }],
    summary:
      "김앤장 M&A 파트너 변호사로 기업결합과 계열 재편 자문을 한다. 우리 독자 대상 해설 기고를 맡기로 했고 '지주사 전환과 공정거래법'을 주제로 정했다. 클래식 음악과 요가를 즐긴다.",
  },
  {
    name: "한승현",
    company: "LG화학",
    title: "CFO",
    industry: "에너지·화학",
    phone: "010-0627-3301",
    email: "seunghyun.han@lgchem-demo.example",
    firstMetPlace: "기업설명회(IR) 현장",
    relationshipTypes: ["customer"],
    tags: ["배터리", "자회사 지분", "골프", "낚시"],
    notes: [
      {
        daysAgo: 330,
        body: "IR 끝나고 짧게 인사. LG화학 CFO. 배터리 자회사 지분 활용 방안 질문이 많았다고 피곤해함. 우리 기사 정확했다고 칭찬.",
        summary: "기업설명회 후 인사. 배터리 자회사 지분 활용 질문이 많았다고 함. 우리 기사가 정확했다고 평가.",
      },
      {
        daysAgo: 28,
        body: "여의도 저녁. 신사업 투자 재원 마련 방식 여러 가지 검토 중이라고만(구체안은 말 안 함). 내년 우리 CFO 라운드테이블 참석 긍정적. 바다낚시 좋아해서 거제 이야기.",
        summary: "신사업 투자 재원 마련 방식을 여러 가지로 검토 중(구체안 비공개). 내년 CFO 라운드테이블 참석에 긍정적. 바다낚시를 좋아함.",
      },
    ],
    followUps: [
      { text: "CFO 라운드테이블 초청장 보내기", fromNote: 1 },
      { text: "기사 나가기 전 사실 확인 연락 (재원 조달 관련)", fromNote: 1 },
    ],
    summary:
      "LG화학 CFO로 배터리 자회사 지분 활용과 신사업 투자 재원 마련을 고민한다. 우리 기사의 정확성을 높게 평가하며 내년 CFO 라운드테이블 참석에 긍정적이다. 골프와 바다낚시를 좋아한다.",
    briefing: {
      keyFacts: [
        "LG화학 CFO — 배터리 자회사 지분 활용과 신사업 재원 조달의 최종 책임자",
        "우리 기사의 정확성을 신뢰함: 사실 확인 연락을 꼭 거치는 것이 관계의 핵심",
        "내년 CFO 라운드테이블 참석에 긍정적",
        "골프와 거제 바다낚시를 좋아함",
      ],
      lastMeeting: "약 한 달 전 여의도 저녁. 신사업 투자 재원 마련 방식을 여러 가지 검토 중이라고만 했고, CFO 라운드테이블 참석에 긍정적이었습니다.",
      openThreads: [
        "CFO 라운드테이블 초청장을 아직 보내지 않았습니다.",
        "재원 조달 관련 기사를 쓴다면 보도 전 사실 확인 연락을 약속했습니다.",
      ],
      talkingPoints: [
        "라운드테이블 주제 후보: '대규모 설비투자 시대의 자금조달' — 의견 묻기",
        "해외 투자자들이 요즘 가장 많이 묻는 질문",
        "낚시 일정 가볍게",
      ],
    },
  },
  {
    name: "윤지아",
    company: "금융감독원",
    title: "기업공시국 팀장",
    industry: "감독기관·거래소",
    phone: "010-0349-6610",
    email: "jia.yoon@fss-demo.example",
    firstMetPlace: "공시 제도 개선 간담회",
    relationshipTypes: ["other"],
    tags: ["공시 제도", "증권신고서", "독서 모임"],
    notes: [
      {
        daysAgo: 190,
        body: "공시 제도 간담회. 금감원 기업공시국 팀장. 증권신고서 정정 요구 기준에 대한 오해가 많다고. 언론이 제도 취지를 정확히 써 주면 좋겠다고 함.",
        summary: "공시 제도 간담회에서 만남. 증권신고서 정정 요구 기준에 대한 오해가 많다며 정확한 보도를 바람.",
      },
      {
        daysAgo: 60,
        body: "여의도 점심(더치페이). 내년 공시 제도 개편 방향 공개 가능한 범위에서 설명. 해설 기사 쓰기 전에 사실관계 확인해 주겠다고. 월 1회 독서 모임 운영.",
        summary: "내년 공시 제도 개편 방향을 공개 가능한 범위에서 설명. 해설 기사 전 사실관계 확인을 돕기로 함. 독서 모임을 운영함.",
      },
    ],
    followUps: [{ text: "공시 제도 개편 해설 기사 초안 사실관계 확인 요청", fromNote: 1 }],
    summary:
      "금융감독원 기업공시국 팀장으로 증권신고서와 공시 제도를 담당한다. 제도 취지가 정확히 보도되기를 바라며 내년 공시 제도 개편 해설 기사의 사실관계 확인을 돕기로 했다. 독서 모임을 운영한다.",
  },
  {
    name: "오태경",
    company: "한화",
    title: "전략부문 상무",
    industry: "지주·그룹 전략",
    phone: "010-0861-4407",
    email: "taekyung.oh@hanwha-demo.example",
    firstMetPlace: "방산·항공우주 투자 포럼",
    relationshipTypes: ["partner", "customer"],
    tags: ["그룹 전략", "방산", "마라톤", "해외 경험"],
    notes: [
      {
        daysAgo: 160,
        body: "방산·항공우주 포럼. 한화 전략부문 상무, 해외 M&A 실무 경험. 방산 수출 확대로 그룹 내 자원 배분 고민이 많다고. 춘천 마라톤 완주.",
        summary: "방산·항공우주 포럼에서 만남. 해외 M&A 경험이 있는 전략 임원으로 그룹 내 자원 배분을 고민 중. 마라톤을 완주함.",
      },
      {
        daysAgo: 25,
        body: "광화문 점심. 해외 방산 업체 지분 투자 기회 계속 보는 중(대상은 비공개). 우리 신년 포럼에서 '방산 수출과 자본시장' 세션 제안했더니 관심. 사모펀드 쪽 시각도 듣고 싶어함.",
        summary: "해외 방산 업체 지분 투자 기회를 계속 검토 중(대상 비공개). 신년 포럼 '방산 수출과 자본시장' 세션에 관심. 사모펀드 시각도 듣고 싶어 함.",
      },
    ],
    followUps: [
      { text: "신년 포럼 '방산 수출과 자본시장' 세션 기획안 보내기", fromNote: 1 },
      { text: "MBK파트너스 강도윤 파트너 소개 검토", fromNote: 1 },
    ],
    summary:
      "한화 전략부문 상무로 해외 M&A 실무 경험이 있으며, 방산 수출 확대에 따른 그룹 내 자원 배분과 해외 지분 투자 기회를 검토한다. 신년 포럼 방산 세션에 관심을 보였고 사모펀드의 시각을 듣고 싶어 한다. 마라톤을 즐긴다.",
  },
];

// ---------------------------------------------------------------------------------------
// Building blocks for generated people
// ---------------------------------------------------------------------------------------

export type IndustrySpec = {
  name: string;
  /** Real company / institution names; `domain` is only for the fictional .example email.
   *  `titles` overrides the industry's titles where roles differ by organization. */
  companies: { name: string; domain: string; titles?: string[] }[];
  titles: string[];
  types: RelationshipType[];
  tags: string[];
  /** Conversation topics: [memo sentence, short summary phrase]. No figures, no named deals. */
  topics: [string, string][];
  groupReason: string;
};

export const INDUSTRIES: IndustrySpec[] = [
  {
    name: "반도체·전자",
    companies: [
      { name: "삼성전자", domain: "samsung" },
      { name: "SK하이닉스", domain: "skhynix" },
      { name: "LG전자", domain: "lge" },
      { name: "삼성전기", domain: "samsung-em" },
    ],
    titles: ["IR그룹장", "재무팀 상무", "경영지원실 전무", "전략기획 상무"],
    types: ["customer", "partner"],
    tags: ["반도체", "설비투자"],
    topics: [
      ["HBM 투자 사이클에 대한 외국인 투자자 질문이 많다고 함", "외국인 투자자의 HBM 투자 질문"],
      ["해외 공장 투자 재원 마련 방식을 고민 중이라고 함", "해외 공장 투자 재원 고민"],
      ["주주환원 확대 요구에 대한 내부 논의 분위기를 들음", "주주환원 확대 논의"],
    ],
    groupReason: "반도체·전자 대형주의 재무·IR 임원들로, 설비투자와 주주환원 흐름을 가장 먼저 읽을 수 있는 사람들입니다.",
  },
  {
    name: "자동차",
    companies: [
      { name: "현대자동차", domain: "hyundai" },
      { name: "기아", domain: "kia" },
      { name: "현대모비스", domain: "mobis" },
    ],
    titles: ["IR담당 상무", "재경본부 상무", "전략기획 실장"],
    types: ["customer"],
    tags: ["자동차", "밸류업"],
    topics: [
      ["자사주 소각 정책에 대한 시장 반응을 궁금해함", "자사주 소각 정책 반응"],
      ["관세 리스크에 대한 투자자 문의가 늘었다고 함", "관세 리스크 투자자 문의"],
      ["전기차 전환 투자 계획 설명 방식을 고민 중", "전기차 투자 설명 방식"],
    ],
    groupReason: "자동차 그룹 IR·재무 임원들로, 밸류업과 주주환원 기사의 핵심 취재원이자 잠재 후원사입니다.",
  },
  {
    name: "에너지·화학",
    companies: [
      { name: "SK이노베이션", domain: "skinnovation" },
      { name: "LG화학", domain: "lgchem" },
      { name: "롯데케미칼", domain: "lottechem" },
      { name: "S-Oil", domain: "s-oil" },
    ],
    titles: ["재무실장", "CFO", "IR담당 상무", "자금팀장"],
    types: ["customer", "partner"],
    tags: ["회사채", "사업 재편"],
    topics: [
      ["업황 부진으로 회사채 차환 시기를 저울질 중이라고 함", "회사채 차환 시기 고민"],
      ["비핵심 자산 정리 방향을 고민 중이라고 함", "비핵심 자산 정리 고민"],
      ["신용등급 전망에 대한 신평사 미팅 분위기를 들음", "신용등급 전망"],
    ],
    groupReason: "업황 부진 속 재무구조 개선과 자금조달이 화두인 화학·에너지 기업 재무 임원들입니다.",
  },
  {
    name: "지주·그룹 전략",
    companies: [
      { name: "SK", domain: "sk-holdings" },
      { name: "LG", domain: "lg-corp" },
      { name: "한화", domain: "hanwha" },
      { name: "롯데지주", domain: "lotte" },
      { name: "CJ", domain: "cj" },
      { name: "두산", domain: "doosan" },
    ],
    titles: ["전략부문 상무", "경영전략실 전무", "재무팀장", "사업지원 TF 상무"],
    types: ["partner", "customer"],
    tags: ["그룹 전략", "지배구조"],
    topics: [
      ["계열사 재편 방향을 공개 가능한 범위에서 설명함", "계열사 재편 방향"],
      ["지주사 할인 해소 방안에 대한 고민을 들음", "지주사 할인 해소"],
      ["해외 M&A 기회를 계속 보고 있다고 함(대상 비공개)", "해외 M&A 검토"],
    ],
    groupReason: "그룹 지주사·전략 조직 임원들로, 지배구조와 계열 재편 기사의 흐름을 좌우하는 사람들입니다.",
  },
  {
    name: "금융지주·은행",
    companies: [
      { name: "KB금융", domain: "kbfg" },
      { name: "신한지주", domain: "shinhan" },
      { name: "하나금융지주", domain: "hanafn" },
      { name: "우리금융지주", domain: "woorifg" },
    ],
    titles: ["IR본부장", "CFO", "전략기획 상무"],
    types: ["customer"],
    tags: ["금융지주", "밸류업"],
    topics: [
      ["주주환원율 목표에 대한 해외 투자자 반응을 들음", "주주환원율 목표 반응"],
      ["비은행 M&A 관심을 이야기함(대상 비공개)", "비은행 M&A 관심"],
    ],
    groupReason: "금융지주 IR·재무 임원들로, 밸류업 공시와 비은행 M&A의 핵심 취재원이자 후원 가능성이 높습니다.",
  },
  {
    name: "증권·IB",
    companies: [
      { name: "미래에셋증권", domain: "miraeasset" },
      { name: "한국투자증권", domain: "truefriend" },
      { name: "NH투자증권", domain: "nhqv" },
      { name: "KB증권", domain: "kbsec" },
      { name: "삼성증권", domain: "samsungpop" },
    ],
    titles: ["IB본부장", "ECM본부장", "DCM부장", "인수금융 부장", "커버리지 상무"],
    types: ["partner"],
    tags: ["증권사 IB", "딜 소싱"],
    topics: [
      ["공모채 수요예측 분위기가 좋아졌다고 함", "공모채 수요예측 분위기"],
      ["대형 IPO가 내년으로 밀리는 분위기를 들음", "IPO 일정 연기 분위기"],
      ["인수금융 시장 금리 동향을 들음", "인수금융 금리 동향"],
      ["리그테이블 경쟁 이야기를 나눔", "리그테이블 경쟁"],
    ],
    groupReason: "딜을 가장 먼저 아는 증권사 IB 실무 책임자들로, 매체의 핵심 취재원 네트워크입니다.",
  },
  {
    name: "사모펀드",
    companies: [
      { name: "MBK파트너스", domain: "mbk" },
      { name: "IMM프라이빗에쿼티", domain: "imm" },
      { name: "한앤컴퍼니", domain: "hahn" },
      { name: "스틱인베스트먼트", domain: "stic" },
    ],
    titles: ["파트너", "전무", "투자총괄 상무", "본부장"],
    types: ["partner"],
    tags: ["사모펀드", "엑시트"],
    topics: [
      ["엑시트 환경이 어렵다는 이야기를 들음(배경 설명만)", "엑시트 환경 악화"],
      ["출자자(LP) 모집 분위기를 들음", "LP 모집 분위기"],
      ["바이아웃 대상 섹터 관심사를 이야기함", "바이아웃 관심 섹터"],
    ],
    groupReason: "사모펀드 파트너급 인사들로, M&A·엑시트 동향을 배경 설명으로 들려주는 사람들입니다.",
  },
  {
    name: "유통·소비재",
    companies: [
      { name: "이마트", domain: "emart" },
      { name: "롯데쇼핑", domain: "lotteshopping" },
      { name: "CJ제일제당", domain: "cj-cheiljedang" },
      { name: "아모레퍼시픽", domain: "amorepacific" },
    ],
    titles: ["재무담당 상무", "IR팀장", "경영기획 상무"],
    types: ["customer"],
    tags: ["유통", "자산 유동화"],
    topics: [
      ["점포 자산 유동화 방안을 검토 중이라고 함", "자산 유동화 검토"],
      ["해외 사업 재편 방향을 들음", "해외 사업 재편"],
    ],
    groupReason: "유통·소비재 대기업 재무 임원들로, 자산 유동화와 사업 재편 기사의 취재원입니다.",
  },
  {
    name: "건설·중공업",
    companies: [
      { name: "현대건설", domain: "hdec" },
      { name: "HD현대중공업", domain: "hhi" },
      { name: "삼성물산", domain: "samsungcnt" },
      { name: "두산에너빌리티", domain: "doosanenerbility" },
    ],
    titles: ["재무실장", "IR담당 상무", "자금 담당 상무"],
    types: ["customer", "partner"],
    tags: ["수주", "PF"],
    topics: [
      ["PF 우발채무에 대한 시장 우려를 설명함", "PF 우발채무 우려"],
      ["해외 수주 확대에 따른 자금 계획을 들음", "해외 수주 자금 계획"],
    ],
    groupReason: "건설·중공업 재무 임원들로, 수주와 PF 리스크 기사의 핵심 취재원입니다.",
  },
  {
    name: "플랫폼·통신",
    companies: [
      { name: "NAVER", domain: "navercorp" },
      { name: "카카오", domain: "kakaocorp" },
      { name: "KT", domain: "kt" },
      { name: "SK텔레콤", domain: "sktelecom" },
    ],
    titles: ["CFO", "IR실장", "투자전략 상무"],
    types: ["customer", "partner"],
    tags: ["플랫폼", "AI 투자"],
    topics: [
      ["AI 데이터센터 투자 재원 이야기를 나눔", "AI 데이터센터 투자"],
      ["계열사 상장 정책 변화를 들음", "계열사 상장 정책"],
    ],
    groupReason: "플랫폼·통신 대형주 재무 임원들로, AI 투자와 계열사 상장 이슈의 취재원입니다.",
  },
  {
    name: "바이오·제약",
    companies: [
      { name: "삼성바이오로직스", domain: "samsungbiologics" },
      { name: "셀트리온", domain: "celltrion" },
      { name: "유한양행", domain: "yuhan" },
    ],
    titles: ["IR담당 상무", "재무팀장", "사업개발 전무"],
    types: ["customer"],
    tags: ["바이오", "기술수출"],
    topics: [
      ["기술수출 공시 기준에 대한 고민을 들음", "기술수출 공시 기준"],
      ["해외 생산시설 투자 계획을 설명함", "해외 생산시설 투자"],
    ],
    groupReason: "바이오·제약 대형주 IR·재무 임원들로, 기술수출과 대규모 투자 공시의 취재원입니다.",
  },
  {
    name: "법률·회계",
    companies: [
      { name: "김앤장 법률사무소", domain: "kimchang", titles: ["M&A 파트너 변호사", "자본시장 파트너 변호사", "공정거래 파트너 변호사"] },
      { name: "법무법인 광장", domain: "leeko", titles: ["M&A 파트너 변호사", "자본시장 파트너 변호사"] },
      { name: "법무법인 태평양", domain: "bkl", titles: ["M&A 파트너 변호사", "금융규제 파트너 변호사"] },
      { name: "삼일PwC", domain: "samil", titles: ["Deal 부문 파트너", "재무실사 전무"] },
      { name: "삼정KPMG", domain: "samjong", titles: ["Deal Advisory 파트너", "가치평가 전무"] },
    ],
    titles: ["파트너"],
    types: ["partner"],
    tags: ["M&A 자문", "기고자"],
    topics: [
      ["기업결합 심사가 길어지는 문제를 이야기함", "기업결합 심사 장기화"],
      ["상법 개정에 따른 이사회 대응 자문이 늘었다고 함", "상법 개정 대응 자문"],
      ["실사 단계 딜이 늘었다는 업계 분위기를 들음", "실사 단계 딜 증가"],
    ],
    groupReason: "로펌·회계법인 M&A 전문가들로, 해설 기고와 제도 변화 취재에 도움을 받을 수 있습니다.",
  },
  {
    name: "감독기관·거래소",
    companies: [
      { name: "금융감독원", domain: "fss", titles: ["기업공시국 팀장", "자본시장감독국 부국장", "공시심사실 팀장"] },
      { name: "한국거래소", domain: "krx", titles: ["상장심사 부장", "유가증권시장본부 팀장", "공시총괄 부장"] },
      { name: "금융위원회", domain: "fsc", titles: ["자본시장과 사무관", "공정시장과 서기관"] },
    ],
    titles: ["팀장"],
    types: ["other"],
    tags: ["공시 제도", "상장 심사"],
    topics: [
      ["상장 심사 기간 단축 방안 이야기를 들음", "상장 심사 기간 단축"],
      ["밸류업 공시 참여 현황을 설명함", "밸류업 공시 참여 현황"],
    ],
    groupReason: "감독기관·거래소 실무 책임자들로, 제도 변화 기사의 사실관계 확인 창구입니다.",
  },
];

/** Interest tags with a memo sentence, a summary phrase, and why people share it. */
export const INTERESTS: { tag: string; memo: string; phrase: string; reason: string }[] = [
  { tag: "골프", memo: "주말마다 골프 친다고, 다음에 라운딩 같이 가자고 함", phrase: "골프를 즐긴다", reason: "주말 골프를 즐기는 임원들입니다. 후원사 초청 라운딩 명단으로 쓰기 좋습니다." },
  { tag: "등산", memo: "등산 모임 다닌다고, 지난달 지리산 종주했다고", phrase: "등산을 좋아한다", reason: "등산을 즐기는 사람들입니다." },
  { tag: "와인", memo: "와인 좋아해서 요즘 마시는 와인 추천해 줌", phrase: "와인 애호가다", reason: "와인 애호가들로, 연말 와인 디너 초청 명단으로 좋습니다." },
  { tag: "러닝", memo: "아침마다 5km 달린다고, 마라톤 준비 중", phrase: "러닝을 한다", reason: "러닝·마라톤을 즐기는 사람들입니다." },
  { tag: "테니스", memo: "테니스 레슨 받는 중, 주말 복식 멤버 구한다고 함", phrase: "테니스를 친다", reason: "테니스를 치는 사람들입니다." },
  { tag: "클래식 음악", memo: "클래식 공연 자주 간다고, 다음 시즌 패키지 끊었다고 함", phrase: "클래식 공연을 즐긴다", reason: "클래식 음악을 좋아하는 사람들로, 문화 행사 초청에 좋습니다." },
  { tag: "위스키", memo: "위스키 모임 나간다고, 싱글몰트 이야기 한참 함", phrase: "위스키를 좋아한다", reason: "위스키를 즐기는 사람들입니다." },
  { tag: "낚시", memo: "바다낚시 좋아해서 주말에 자주 간다고 함", phrase: "낚시를 즐긴다", reason: "낚시를 좋아하는 사람들입니다." },
  { tag: "독서 모임", memo: "독서 모임 하고 있다고, 요즘 읽는 책 추천해 줌", phrase: "독서 모임을 한다", reason: "독서 모임을 하는 사람들로, 책 이야기로 가까워지기 좋습니다." },
  { tag: "야구", memo: "야구 시즌권 있다고, 다음에 같이 직관 가자고 함", phrase: "야구 팬이다", reason: "야구 팬들로, 직관 약속을 잡기 좋습니다." },
  { tag: "미술 컬렉팅", memo: "요즘 미술품 컬렉팅에 관심 많다고, 아트페어 다녀왔다고", phrase: "미술 컬렉팅에 관심이 많다", reason: "미술에 관심 있는 사람들로, 아트페어 동행이나 갤러리 행사 초청에 좋습니다." },
  { tag: "자녀 유학", memo: "아이가 미국 유학 중이라 방학 때 들어온다고", phrase: "자녀가 유학 중이다", reason: "자녀 유학 이야기를 나눌 수 있는 사람들입니다." },
];

export const TRAITS: { tag: string; memo: string; phrase: string }[] = [
  { tag: "술 안 마심", memo: "술은 안 마신다고 해서 다음엔 점심이나 커피로", phrase: "술은 마시지 않는다" },
  { tag: "실명 인용 꺼림", memo: "기사에 실명 인용은 피해 달라고 함, 배경 설명만", phrase: "실명 인용을 꺼려 배경 설명 취재원으로만 활용한다" },
  { tag: "아침형", memo: "아침 7시 조찬도 괜찮다고", phrase: "조찬 미팅을 선호한다" },
  { tag: "해외 경험", memo: "뉴욕 법인에서 오래 일하다 들어왔다고", phrase: "해외 법인 근무 경험이 있다" },
  { tag: "직설적", memo: "말이 직설적인 편, 결론부터 말하는 걸 좋아함", phrase: "결론부터 말하는 직설적인 스타일이다" },
  { tag: "꼼꼼함", memo: "질문이 아주 꼼꼼함, 자료를 미리 준비해 가야 함", phrase: "꼼꼼해서 자료를 미리 준비해 가는 게 좋다" },
  { tag: "곧 임원 승진 유력", memo: "연말 인사에서 승진 유력하다는 이야기가 돈다고", phrase: "연말 승진이 유력하다는 평이 있다" },
];

/** How a follow-up meeting happened (the memo's first sentence). */
export const PLACES = [
  "여의도에서 점심",
  "광화문에서 커피",
  "을지로에서 저녁",
  "상대 회사 사옥 방문",
  "증권사 컨퍼런스에서 다시 만남",
  "우리 포럼 행사장에서 다시 만남",
  "조찬 모임",
  "전화 통화",
  "종로에서 점심",
];

/** First-meeting occasions. */
export const FIRST_MET = ["IB 포럼 네트워킹", "기업설명회(IR) 현장", "증권사 리서치 세미나", "업계 송년회", "지인 소개 오찬", "우리 매체 시상식"];

/** Promise sentences in a memo and the follow-up they produce (an IB media CEO's work). */
export const PROMISES: [string, string][] = [
  ["단독 인터뷰 일정 잡기로 함", "단독 인터뷰 일정 잡기"],
  ["신년 IB 포럼 연사로 초청하기로 함", "IB 포럼 연사 초청장 보내기"],
  ["후원 제안서 보내 달라고 함", "후원 제안서 보내기"],
  ["관련 기사 나가기 전에 사실 확인 연락 달라고 함", "보도 전 사실 확인 연락하기"],
  ["다음 달에 오찬 한 번 더 하기로 함", "다음 달 오찬 일정 잡기"],
  ["우리 리서치 리포트 보내 드리기로 함", "리서치 리포트 보내기"],
  ["해설 기고 가능하다고 해서 주제 정하기로 함", "기고 주제 정해서 연락하기"],
  ["다른 증권사 IB 쪽 사람 소개해 달라고 함", "증권사 IB 담당자 소개해 드리기"],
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

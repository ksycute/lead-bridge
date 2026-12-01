# Lead Bridge — AI 인맥 기록

만난 사람과 나눈 이야기를 기록하면, AI가 정리·요약하고 다음 미팅을 준비해 주는 **1인용 로컬 웹 앱**입니다.

![그룹 화면 — 관계 유형별 그룹과 AI가 만든 업종 그룹](docs/images/groups.png)

<sub>그룹 화면. 관계 유형(투자자·고객·파트너·동료·기타)은 입력값으로 바로 나누고, 업종·관심사 그룹은 AI가 만듭니다.</sub>

## 왜 만들었나

미팅이 끝나면 상대방의 이름, 특징, 나눈 대화를 적어 두고 다음에 만날 때 다시 읽으며 대화를 이어 갑니다.
하지만 만나는 사람이 너무 많아 다 기억하지 못하고, 기록은 정리되지 않은 채 쌓입니다.
누가 무엇을 부탁했는지, 무엇을 비공개로 해 달라고 했는지, 다음에 무엇을 확인하기로 했는지를 놓치면 관계도 기회도 잃습니다.

## 목적

- **기록은 간단하게**: 미팅 직후 텍스트로 적거나, 차 안에서 음성 메모를 녹음해 올리면 끝.
- **정리는 AI가**: 대화 요약, 프로필 변경 제안(회사·직함·연락처·관계 유형), 태그, 후속 할 일을 AI가 뽑아 줍니다.
- **결정은 사람이**: AI 제안은 확인 화면에서 항목별로 승인·수정·거절하고, 승인한 것만 반영합니다. 원본 기록은 항상 남습니다.
- **인맥을 자산으로**: 미팅 전 1분 브리핑, 업종·관심사별 그룹, 사람 전체의 남은 약속 모아보기, 검색으로 "이 주제는 누구에게 물어볼까"에 바로 답합니다.
- **데이터는 내 PC에**: 로그인도 서버도 없이 이 PC(127.0.0.1)에서만 동작합니다. 외부로 나가는 것은 AI 분석·음성 변환 요청뿐입니다.

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 사람 | 이름·회사·직함·연락처·처음 만난 곳/날·관계 유형, 자유 태그, AI 요약 |
| 명함 등록 | 명함 사진을 올리면 AI가 읽어 새 사람 폼을 채움 (확인 후 저장) |
| 기록 | 텍스트 또는 녹음 파일(m4a·mp3·wav 등) → 음성 변환 → AI 분석 → 확인 화면 |
| 후속 할 일 | 기록에서 나온 약속·요청·확인할 것. 사람별 / 전체 모아보기 |
| 미팅 준비 | 핵심 정보, 지난 만남, 남은 약속, 꺼낼 주제와 질문을 한 화면에 |
| 그룹 | 관계 유형(AI 없이) + 업종·관심사(AI, "다시 만들기"를 누를 때만 갱신) |
| 검색 | 이름·회사·태그·기록 본문 검색, 기록 속 문장으로 바로 이동 |

## 기술 구성

- Next.js 16 (App Router) + React 19 + TypeScript
- SQLite + Drizzle ORM (better-sqlite3 / Windows 실행 파일에서는 `bun:sqlite`)
- shadcn/ui + Tailwind CSS v4 (Notion 스타일 UI)
- AI: Claude Opus 5.5 (`claude-opus-5-5`) — 분석·요약·브리핑·그룹·명함 판독
- 음성 변환: 리턴제로 `sommers`(기본) 또는 OpenAI `gpt-transcribe` — 설정 화면에서 선택, 두 서비스 비교 기능 포함

## 개발 환경에서 실행

Node.js와 npm이 필요합니다.

```bash
npm install
cp packaging/env.local.example .env.local   # API 키 입력
npm run dev                                  # http://127.0.0.1:3000
```

`.env.local`에 넣는 값:

| 변수 | 용도 |
| --- | --- |
| `ANTHROPIC_API_KEY` | AI 분석·요약·브리핑·그룹·명함 판독 (필수) |
| `RTZR_CLIENT_ID`, `RTZR_CLIENT_SECRET` | 리턴제로 음성 변환 |
| `OPENAI_API_KEY` | OpenAI 음성 변환 (비교하거나 기본으로 쓸 때) |

키가 없어도 앱은 동작하며, AI 분석만 실패로 표시되고 기록은 그대로 저장됩니다.

데이터(SQLite DB, 녹음, 명함 사진)는 `data/` 폴더에 저장됩니다. 백업은 이 폴더를 통째로 복사하면 됩니다.

### 테스트

```bash
npm test                     # 단위 테스트 (Vitest)
npm run lint && npx tsc --noEmit
npm run build && npm run e2e # HTTP 수준 E2E (가짜 AI, 임시 데이터 폴더 사용)
```

## Windows에 독립 실행 파일로 배포하기

Node.js나 npm이 없는 Windows PC에서도 **실행 파일 하나**로 쓸 수 있게 패키징합니다. 빌드는 Windows에서도, Linux/WSL에서도(크로스 컴파일) 할 수 있습니다. Bun은 devDependency로 함께 설치됩니다.

### 1. 빌드

```bash
npm install
npm run build:win
```

결과물은 `dist/` 폴더에 생깁니다.

```
dist/
├── lead-bridge.exe        # 앱 전체가 들어 있는 단일 실행 파일
├── README.txt             # 사용자용 안내
└── .env.local.example     # 설정 파일 견본
```

옵션:

- `npm run build:win -- --skip-next-build` — 이미 만든 `.next/standalone`을 재사용
- `npm run build:win -- --target=linux` — 같은 구성을 Linux 실행 파일로 빌드(로컬 확인용)
- 아이콘·버전 정보(`packaging/icon.ico`)는 Windows에서 빌드할 때만 들어갑니다(Bun 제한).

### 2. 배포

`dist/` 폴더의 세 파일을 사용자 PC의 원하는 폴더(예: `D:\LeadBridge`)에 복사합니다.

1. `.env.local.example`의 이름을 `.env.local`로 바꾸고 API 키를 채웁니다. `lead-bridge.exe`와 같은 폴더에 있어야 합니다.
2. `lead-bridge.exe`를 더블클릭하면 콘솔 창이 뜨고 브라우저에서 앱이 열립니다. 처음 실행할 때만 앱 파일을 푸느라 몇 초 더 걸립니다.
3. 끝내려면 콘솔 창을 닫습니다.

설정 값을 바꾼 뒤에는 앱을 닫고 다시 실행해야 적용됩니다.

### 3. 실행 파일이 하는 일

```
lead-bridge.exe
 ├─ 내장된 앱(app.tar.gz)을 %LOCALAPPDATA%\LeadBridge\app\<빌드ID> 에 한 번만 풀기
 ├─ exe 옆의 .env.local / .env 읽기
 ├─ 데이터 폴더 결정: exe 옆 data\  (쓸 수 없으면 %LOCALAPPDATA%\LeadBridge\data)
 ├─ 내장 Bun 런타임으로 Next.js 서버 실행 — 127.0.0.1, 포트 3000~3020 중 빈 곳
 └─ 기본 브라우저로 앱 열기
```

빌드 과정은 `scripts/build-windows.ts`, 실행 로직은 `packaging/launcher.ts`에 있습니다.

1. `next build` (standalone 출력)
2. 서버 파일 모으기: standalone + 정적 파일 + `drizzle/` 마이그레이션 + 대상 OS용 sharp 바이너리. `.env*`, `data`, `src`는 절대 넣지 않습니다.
3. `.build/app.tar.gz`로 압축
4. `bun build --compile`로 런처와 압축 파일을 `lead-bridge.exe` 하나로 묶기

### 4. 데이터와 업데이트

- 기록·녹음·명함 사진은 `lead-bridge.exe` 옆 `data\` 폴더에 저장됩니다. 백업은 이 폴더를 복사합니다.
- 새 버전으로 업데이트할 때는 `lead-bridge.exe`만 바꾸면 됩니다. `data\`와 `.env.local`은 그대로 둡니다. DB 마이그레이션은 앱이 열릴 때 자동으로 실행됩니다.
- 앱 파일이 깨졌다면 `%LOCALAPPDATA%\LeadBridge\app` 폴더를 지우고 다시 실행합니다(데이터 폴더는 지우지 마세요).
- 앱은 이 PC에서만 접속됩니다. 같은 네트워크의 다른 기기에서는 열리지 않습니다.

### 5. 패키지 검증

빈 폴더에서 가짜 AI로 실행 파일을 띄운 뒤 E2E 테스트를 돌립니다(테스트는 빈 DB를 가정합니다).

```bash
LEAD_BRIDGE_FAKE_AI=1 LEAD_BRIDGE_NO_BROWSER=1 PORT=3100 ./lead-bridge   # 또는 lead-bridge.exe
E2E_EXTERNAL_BASE=http://127.0.0.1:3100 npm run e2e
```

## 데모

가상의 인물 100명(기록 약 220개, AI 결과 포함)으로 API 키 없이 시연할 수 있습니다.

```bash
npm run demo:seed   # demo-data/ 에 데모 DB 생성 (실제 data/는 건드리지 않음)
npm run demo        # 데모 데이터로 실행
npm run demo:seed -- --out dist/data   # Windows 실행 파일 옆에 데모 DB 생성
```

회사 이름은 실제지만 인물·대화·딜 내용은 모두 지어낸 것이며, 데모 DB로 열면 모든 화면에 "데모 데이터 — 사실이 아닙니다" 띠가 표시됩니다. 시연 순서는 [docs/demo.md](docs/demo.md)를 보세요.

## 문서

- 스펙: `.scratch/people-memory/spec.md`
- 데모 가이드: [docs/demo.md](docs/demo.md)
- 개발 규칙: [CLAUDE.md](CLAUDE.md), [AGENTS.md](AGENTS.md)

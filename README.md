# 밀감 (milgam) — 배움을 한 조각씩.

온라인 강의 완강 계획 플래너. 자세한 요구사항은 [PRD.md](./PRD.md) 참고.

## 실행

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # 프로덕션 빌드
```

## 구조

```
src/
  app/
    page.tsx              화면 1 · 메인 (학습 목적 선택)
    register/page.tsx     화면 2 · 강의 등록
    simulate/page.tsx     화면 3 · 완강 시뮬레이션
    dashboard/page.tsx    화면 4 · 대시보드 (진도 체크, 일정 재조정)
    layout.tsx, globals.css
  components/             Header, Orange(밀감 한 알·조각·바구니), CompareChart, ui
  lib/
    types.ts              데이터 타입
    store.ts              LocalStorage 저장 (useSyncExternalStore)
    plan.ts               완강 계산·계획 배분
    reschedule.ts         밀린 일정 재조정
    date.ts               날짜 유틸
```

## 마일스톤

- [x] M1: 4개 화면, 직접 입력, 계산, 진도 관리, 재조정, 로컬 저장
- [ ] M2-1: YouTube Data API 연동
- [ ] M2-2: 텍스트 붙여넣기 + AI 정리
- [ ] M3: 검증·배포

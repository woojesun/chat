# woojesun — day04/chat

Node.js + Socket.io 기반 익명 채팅앱. 방(room) 개념이 있으며, 같은 방 사용자끼리만 메시지를 주고받는다.

## 실행

```bash
npm install
npm run dev   # nodemon 개발 모드 (파일 변경 시 자동 재시작)
```

접속: http://localhost:3000

## 파일 구조

```
chat/
├── server.js          ← Express + Socket.io 서버 (포트 3000)
├── package.json
└── public/
    ├── index.html     ← 단일 페이지 SPA (로비 + 채팅방)
    ├── style.css      ← 다크 테마 스타일
    └── app.js         ← Socket.io 클라이언트 로직
```

## 아키텍처

| 레이어 | 파일 | 역할 |
|--------|------|------|
| 서버 | `server.js` | Express 정적 파일 서빙 + Socket.io 이벤트 처리 |
| 데이터 | `server.js` (in-memory) | 방 목록·접속자 메모리 관리, DB 없음 |
| 프론트 | `public/index.html` | 로비/채팅 화면 HTML 구조 |
| 클라이언트 | `public/app.js` | Socket.io 연결, 화면 전환, 메시지 렌더링 |

## 주요 기능

- **닉네임**: 입장 시 직접 입력
- **방 목록**: 방 이름 + 현재 인원 수 + 🔒 비밀번호 여부 표시
- **방 만들기**: 비밀번호 없음 / 비밀번호 있음 선택 가능
- **채팅**: 내 메시지 오른쪽, 상대 메시지 왼쪽 정렬
- **시스템 메시지**: 입장/퇴장 알림 (채팅창 중앙 회색 텍스트)
- **접속자 사이드바**: 현재 방 접속자 실시간 표시
- **빈 방 자동 삭제**: 마지막 사용자 퇴장 시 방 제거
- **채팅 내역 없음**: 입장 이전 메시지는 보이지 않음

## Socket.io 이벤트

| 이벤트 | 방향 | 설명 |
|--------|------|------|
| `getRooms` | client→server | 방 목록 요청 |
| `roomList` | server→client | 방 목록 응답 |
| `createRoom` | client→server | 방 생성 (name, password) |
| `joinRoom` | client→server | 방 입장 (roomId, nickname, password) |
| `leaveRoom` | client→server | 방 퇴장 |
| `sendMessage` | client→server | 메시지 전송 |
| `message` | server→client | 메시지 수신 (nickname, text, time) |
| `systemMessage` | server→client | 입장/퇴장 알림 |
| `userList` | server→client | 접속자 목록 갱신 |

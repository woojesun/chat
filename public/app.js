const socket = io();

// ── 화면 요소 ──
const lobbyScreen = document.getElementById('lobby');
const chatRoomScreen = document.getElementById('chatRoom');

const nicknameInput = document.getElementById('nicknameInput');
const roomList = document.getElementById('roomList');
const createRoomBtn = document.getElementById('createRoomBtn');

const createModal = document.getElementById('createModal');
const newRoomName = document.getElementById('newRoomName');
const usePassword = document.getElementById('usePassword');
const newRoomPassword = document.getElementById('newRoomPassword');
const cancelCreate = document.getElementById('cancelCreate');
const confirmCreate = document.getElementById('confirmCreate');

const passwordModal = document.getElementById('passwordModal');
const passwordInput = document.getElementById('passwordInput');
const cancelPassword = document.getElementById('cancelPassword');
const confirmPassword = document.getElementById('confirmPassword');

const roomTitle = document.getElementById('roomTitle');
const leaveBtn = document.getElementById('leaveBtn');
const messageList = document.getElementById('messageList');
const messageInput = document.getElementById('messageInput');
const sendBtn = document.getElementById('sendBtn');
const userListEl = document.getElementById('userList');

let pendingRoomId = null;
let myNickname = null;

// ── 유틸 ──
function showScreen(name) {
  lobbyScreen.classList.toggle('hidden', name !== 'lobby');
  chatRoomScreen.classList.toggle('hidden', name !== 'chat');
}

function getNickname() {
  return nicknameInput.value.trim();
}

// ── 방 목록 ──
socket.emit('getRooms');

socket.on('roomList', (rooms) => {
  roomList.innerHTML = '';
  if (rooms.length === 0) {
    roomList.innerHTML = '<li class="empty">열린 채팅방이 없습니다.</li>';
    return;
  }
  rooms.forEach((room) => {
    const li = document.createElement('li');
    li.className = 'room-item';
    li.innerHTML = `
      <div class="room-info">
        <span class="room-name">${escHtml(room.name)}</span>
        ${room.hasPassword ? '<span class="lock-icon">🔒</span>' : ''}
        <span class="room-count">${room.userCount}명</span>
      </div>
      <button class="join-btn" data-id="${room.id}" data-has-pw="${room.hasPassword}">입장</button>
    `;
    roomList.appendChild(li);
  });
});

roomList.addEventListener('click', (e) => {
  const btn = e.target.closest('.join-btn');
  if (!btn) return;

  const nick = getNickname();
  if (!nick) { alert('닉네임을 먼저 입력하세요.'); nicknameInput.focus(); return; }

  pendingRoomId = btn.dataset.id;
  const hasPw = btn.dataset.hasPw === 'true';

  if (hasPw) {
    passwordInput.value = '';
    passwordModal.classList.remove('hidden');
    passwordInput.focus();
  } else {
    joinRoom(pendingRoomId, '');
  }
});

// ── 비밀번호 모달 ──
cancelPassword.addEventListener('click', () => { passwordModal.classList.add('hidden'); pendingRoomId = null; });
confirmPassword.addEventListener('click', () => {
  joinRoom(pendingRoomId, passwordInput.value);
  passwordModal.classList.add('hidden');
});
passwordInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmPassword.click(); });

// ── 방 만들기 모달 ──
createRoomBtn.addEventListener('click', () => {
  if (!getNickname()) { alert('닉네임을 먼저 입력하세요.'); nicknameInput.focus(); return; }
  newRoomName.value = '';
  newRoomPassword.value = '';
  usePassword.checked = false;
  newRoomPassword.classList.add('hidden');
  createModal.classList.remove('hidden');
  newRoomName.focus();
});

usePassword.addEventListener('change', () => {
  newRoomPassword.classList.toggle('hidden', !usePassword.checked);
});

cancelCreate.addEventListener('click', () => createModal.classList.add('hidden'));

confirmCreate.addEventListener('click', () => {
  const name = newRoomName.value.trim();
  if (!name) { alert('방 이름을 입력하세요.'); newRoomName.focus(); return; }
  const password = usePassword.checked ? newRoomPassword.value : '';
  socket.emit('createRoom', { name, password }, (res) => {
    if (res.error) { alert(res.error); return; }
    createModal.classList.add('hidden');
    joinRoom(res.roomId, password);
  });
});

newRoomName.addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmCreate.click(); });

// ── 입장 ──
function joinRoom(roomId, password) {
  const nickname = getNickname();
  socket.emit('joinRoom', { roomId, nickname, password }, (res) => {
    if (res.error) { alert(res.error); return; }
    myNickname = nickname;
    roomTitle.textContent = res.roomName;
    messageList.innerHTML = '';
    showScreen('chat');
    messageInput.focus();
  });
}

// ── 나가기 ──
leaveBtn.addEventListener('click', () => {
  socket.emit('leaveRoom');
  showScreen('lobby');
  socket.emit('getRooms');
});

// ── 메시지 송수신 ──
sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') sendMessage(); });

function sendMessage() {
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit('sendMessage', text);
  messageInput.value = '';
}

socket.on('message', ({ nickname, text, time }) => {
  const isMine = nickname === myNickname;
  const li = document.createElement('li');
  li.className = `msg-wrap ${isMine ? 'mine' : 'other'}`;
  li.innerHTML = `
    ${!isMine ? `<span class="msg-nick">${escHtml(nickname)}</span>` : ''}
    <span class="msg-bubble">${escHtml(text)}</span>
    <span class="msg-time">${time}</span>
  `;
  messageList.appendChild(li);
  messageList.scrollTop = messageList.scrollHeight;
});

socket.on('systemMessage', (text) => {
  const li = document.createElement('li');
  li.className = 'msg-system';
  li.textContent = text;
  messageList.appendChild(li);
  messageList.scrollTop = messageList.scrollHeight;
});

// ── 접속자 목록 ──
socket.on('userList', (users) => {
  userListEl.innerHTML = users.map((u) => `<li>${escHtml(u)}</li>`).join('');
});

// ── XSS 방지 ──
function escHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

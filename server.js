const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

// rooms: { [roomId]: { name, password, users: { [socketId]: nickname } } }
const rooms = {};

function getRoomList() {
  return Object.entries(rooms).map(([id, room]) => ({
    id,
    name: room.name,
    userCount: Object.keys(room.users).length,
    hasPassword: !!room.password,
  }));
}

io.on('connection', (socket) => {
  socket.on('getRooms', () => {
    socket.emit('roomList', getRoomList());
  });

  socket.on('createRoom', ({ name, password }, cb) => {
    const trimmed = name.trim();
    if (!trimmed) return cb({ error: '방 이름을 입력하세요.' });

    const duplicate = Object.values(rooms).find((r) => r.name === trimmed);
    if (duplicate) return cb({ error: '이미 존재하는 방 이름입니다.' });

    const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    rooms[roomId] = { name: trimmed, password: password || '', users: {} };
    io.emit('roomList', getRoomList());
    cb({ roomId });
  });

  socket.on('joinRoom', ({ roomId, nickname, password }, cb) => {
    const room = rooms[roomId];
    if (!room) return cb({ error: '존재하지 않는 방입니다.' });
    if (room.password && room.password !== password) return cb({ error: '비밀번호가 틀렸습니다.' });

    const trimmedNick = nickname.trim();
    if (!trimmedNick) return cb({ error: '닉네임을 입력하세요.' });

    socket.join(roomId);
    socket.data.roomId = roomId;
    socket.data.nickname = trimmedNick;
    room.users[socket.id] = trimmedNick;

    const userList = Object.values(room.users);
    io.to(roomId).emit('userList', userList);
    socket.to(roomId).emit('systemMessage', `${trimmedNick}님이 입장했습니다.`);
    io.emit('roomList', getRoomList());
    cb({ ok: true, roomName: room.name });
  });

  socket.on('sendMessage', (text) => {
    const { roomId, nickname } = socket.data;
    if (!roomId || !nickname) return;
    io.to(roomId).emit('message', { nickname, text, time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) });
  });

  socket.on('leaveRoom', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

function leaveCurrentRoom(socket) {
  const { roomId, nickname } = socket.data;
  if (!roomId || !rooms[roomId]) return;

  socket.leave(roomId);
  delete rooms[roomId].users[socket.id];
  socket.data.roomId = null;
  socket.data.nickname = null;

  if (Object.keys(rooms[roomId].users).length === 0) {
    delete rooms[roomId];
  } else {
    const userList = Object.values(rooms[roomId].users);
    io.to(roomId).emit('userList', userList);
    io.to(roomId).emit('systemMessage', `${nickname}님이 퇴장했습니다.`);
  }

  io.emit('roomList', getRoomList());
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`서버 실행 중: http://localhost:${PORT}`));

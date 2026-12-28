/* 던전 액션 서버 — 정적 파일 + 4인 파티 동기화 (의존성 없음, Node 내장 모듈만 사용)
   실행: node server.js   (기본 포트 8080, PORT 환경변수로 변경)
   파티 동기화: 클라이언트 → 서버 POST, 서버 → 클라이언트 SSE(Server-Sent Events) */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.md': 'text/markdown; charset=utf-8' };

/* ---------- 파티 방 ---------- */
const rooms = new Map(); // roomId -> { members: Map(playerId -> {info, res, lastSeen}), hostId }
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newRoomId() {
  let id;
  do { id = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); }
  while (rooms.has(id));
  return id;
}
let playerSeq = 0;
function sanitizeInfo(body) {
  return {
    name: String(body.name || '모험가').slice(0, 10),
    job: String(body.job || 'swordsman').slice(0, 20),
    level: Math.max(1, Math.min(40, parseInt(body.level) || 1)),
  };
}
function memberList(room) {
  return [...room.members.entries()].map(([id, m]) => ({ id, ...m.info, host: id === room.hostId }));
}
function broadcast(room, msg, exceptId) {
  const data = `data: ${JSON.stringify(msg)}\n\n`;
  room.members.forEach((m, id) => { if (id !== exceptId && m.res) { try { m.res.write(data); } catch (e) {} } });
}
function broadcastMembers(room) { broadcast(room, { type: 'members', members: memberList(room) }); }
function cleanupRoom(roomId) {
  const room = rooms.get(roomId);
  if (room && room.members.size === 0) rooms.delete(roomId);
}

/* ---------- HTTP ---------- */
function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise(resolve => {
    let buf = '';
    req.on('data', c => { buf += c; if (buf.length > 65536) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(buf || '{}')); } catch (e) { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);

  /* ----- API ----- */
  if (parts[0] === 'api') {
    if (url.pathname === '/api/health') return sendJson(res, 200, { ok: true, rooms: rooms.size });

    if (req.method === 'POST' && url.pathname === '/api/rooms') {
      const body = await readBody(req);
      const roomId = newRoomId(), playerId = 'p' + (++playerSeq);
      const room = { members: new Map(), hostId: playerId };
      room.members.set(playerId, { info: sanitizeInfo(body), res: null, lastSeen: Date.now() });
      rooms.set(roomId, room);
      console.log(`[방 생성] ${roomId} host=${playerId}`);
      return sendJson(res, 200, { roomId, playerId });
    }

    if (parts[1] === 'rooms' && parts[2]) {
      const roomId = parts[2].toUpperCase(), room = rooms.get(roomId);
      if (!room) return sendJson(res, 404, { error: '방을 찾을 수 없습니다. 코드를 확인하세요.' });

      if (req.method === 'POST' && parts[3] === 'join') {
        if (room.members.size >= 4) return sendJson(res, 409, { error: '방이 가득 찼습니다 (최대 4인).' });
        const body = await readBody(req);
        const playerId = 'p' + (++playerSeq);
        room.members.set(playerId, { info: sanitizeInfo(body), res: null, lastSeen: Date.now() });
        broadcastMembers(room);
        console.log(`[입장] ${roomId} ${playerId} (${room.members.size}/4)`);
        return sendJson(res, 200, { roomId, playerId, members: memberList(room) });
      }

      if (req.method === 'GET' && parts[3] === 'events') {
        const playerId = url.searchParams.get('playerId');
        const member = room.members.get(playerId);
        if (!member) return sendJson(res, 404, { error: '멤버를 찾을 수 없습니다.' });
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache',
          'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' });
        member.res = res; member.lastSeen = Date.now();
        res.write(`data: ${JSON.stringify({ type: 'members', members: memberList(room) })}\n\n`);
        broadcastMembers(room);
        const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
        req.on('close', () => {
          clearInterval(ping);
          room.members.delete(playerId);
          console.log(`[퇴장] ${roomId} ${playerId} (${room.members.size}/4)`);
          if (room.hostId === playerId && room.members.size > 0) {
            room.hostId = room.members.keys().next().value;
          }
          broadcastMembers(room);
          cleanupRoom(roomId);
        });
        return;
      }

      if (req.method === 'POST' && (parts[3] === 'state' || parts[3] === 'action')) {
        const body = await readBody(req);
        const member = room.members.get(body.playerId);
        if (!member) return sendJson(res, 404, { error: '멤버를 찾을 수 없습니다.' });
        member.lastSeen = Date.now();
        if (body.level) member.info.level = Math.max(1, Math.min(40, parseInt(body.level) || 1));
        if (parts[3] === 'state') {
          const { playerId, ...state } = body;
          broadcast(room, { type: 'state', id: playerId, ...state }, playerId);
        } else {
          broadcast(room, { type: 'action', id: body.playerId, action: body.action || {} }, body.playerId);
        }
        return sendJson(res, 200, { ok: true });
      }
    }
    return sendJson(res, 404, { error: '알 수 없는 API' });
  }

  /* ----- 정적 파일 ----- */
  let filePath = path.join(ROOT, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname));
  if (!filePath.startsWith(ROOT)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream',
      'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`⚔ 던전 액션 서버 실행 중`);
  console.log(`   이 컴퓨터에서:  http://localhost:${PORT}`);
  const os = require('os');
  Object.values(os.networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal)
    .forEach(i => console.log(`   같은 와이파이의 폰에서:  http://${i.address}:${PORT}`));
  console.log('   종료: Ctrl+C');
});

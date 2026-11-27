import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { LIVE_PROMPT_TEMPLATES, QUIZ_QUESTIONS } from './src/data/senaContent.ts';
import {
  ApprenticeRegistryEntry,
  BadgeId,
  EvaluationSubmission,
  LiveParticipant,
  LivePromptTemplate,
  LiveResponse,
  LiveRoomState,
  MediaResourceConfig,
  RoomSummary,
  ServerToClientEvent,
  ThematicAxis,
} from './src/types/sena.ts';

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), '.data');
const MEDIA_DIR = path.resolve(DATA_DIR, 'media');
const DATA_FILE = path.join(DATA_DIR, 'sena-rooms.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

interface RoomSocketMeta {
  ws: WebSocket;
  roomCode: string;
  role: 'instructor' | 'apprentice';
  participantId?: string;
  instructorToken?: string;
}

interface InstructorSessionEntry {
  username: string;
  instructorName: string;
  createdAt: number;
  expiresAt: number;
}

const rooms = new Map<string, LiveRoomState>();
const roomCustomPrompts = new Map<string, LivePromptTemplate[]>();
const clients = new Set<RoomSocketMeta>();
const instructorSessions = new Map<string, InstructorSessionEntry>();

function timingSafeEqualStr(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token || null;
}

function isValidInstructorToken(token: string | null | undefined): InstructorSessionEntry | null {
  if (!token) return null;
  const session = instructorSessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    instructorSessions.delete(token);
    return null;
  }
  return session;
}

function requireInstructorAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const token = extractBearerToken(req);
  const session = isValidInstructorToken(token);
  if (!session) {
    res.status(401).json({ error: 'Acceso restringido. Inicia sesión como instructor.' });
    return;
  }
  next();
}

function sanitizeRoomForApprentice(room: LiveRoomState): LiveRoomState {
  return {
    ...room,
    registry: [],
    evaluations: room.evaluations.map((ev) => ({
      ...ev,
      documentNumber: ev.documentNumber ? `***${ev.documentNumber.slice(-4)}` : '',
    })),
  };
}

function ensureDataDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(MEDIA_DIR)) {
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
  }
}

function defaultMedia(): { himno: MediaResourceConfig; presentacion: MediaResourceConfig } {
  return {
    himno: {
      slot: 'himno',
      title: 'Himno Oficial del SENA',
      sourceType: 'url',
      url: 'https://www.youtube-nocookie.com/embed/ZejiOSVZMyI',
      updatedAt: Date.now(),
    },
    presentacion: {
      slot: 'presentacion',
      title: 'Presentación Institucional SENA',
      sourceType: 'none',
      url: '',
      updatedAt: Date.now(),
    },
  };
}

function hydrateRoom(raw: Partial<LiveRoomState> & { roomCode: string }): LiveRoomState {
  const fallbackMedia = defaultMedia();
  return {
    roomCode: normalizeCode(raw.roomCode),
    fichaNumber: raw.fichaNumber || normalizeCode(raw.roomCode),
    programName: raw.programName || 'Formación Titulada SENA',
    instructorName: raw.instructorName || 'Instructor SENA',
    archived: Boolean(raw.archived),
    activePromptId: raw.activePromptId ?? LIVE_PROMPT_TEMPLATES[0].id,
    activePrompt: raw.activePrompt ?? LIVE_PROMPT_TEMPLATES[0],
    revealAnswer: Boolean(raw.revealAnswer),
    createdAt: raw.createdAt || Date.now(),
    media: {
      himno: raw.media?.himno ?? fallbackMedia.himno,
      presentacion: raw.media?.presentacion ?? fallbackMedia.presentacion,
    },
    registry: Array.isArray(raw.registry) ? raw.registry : [],
    participants: Array.isArray(raw.participants)
      ? raw.participants.map((p) => ({ ...p, connected: false }))
      : [],
    responses: Array.isArray(raw.responses) ? raw.responses : [],
    evaluations: Array.isArray(raw.evaluations)
      ? raw.evaluations.map((ev) => ({
          ...ev,
          apprenticeId: ev.apprenticeId || ev.id,
          documentNumber: ev.documentNumber || '',
          points: typeof ev.points === 'number' ? ev.points : ev.score * 100,
          maxStreak: typeof ev.maxStreak === 'number' ? ev.maxStreak : ev.score,
          badges: Array.isArray(ev.badges) ? ev.badges : [],
        }))
      : [],
  };
}

function saveRoomsToDisk() {
  try {
    ensureDataDirs();
    const serializable = Array.from(rooms.values()).map((room) => ({
      ...room,
      participants: room.participants.map((p) => ({ ...p, connected: false })),
    }));
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(serializable, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.error('Error persisting rooms:', err);
  }
}

function loadRoomsFromDisk() {
  ensureDataDirs();
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as (Partial<LiveRoomState> & { roomCode: string })[];
      for (const room of parsed) {
        const hydrated = hydrateRoom(room);
        rooms.set(hydrated.roomCode, hydrated);
      }
    }
  } catch (err) {
    console.error('Error loading persisted rooms:', err);
  }

  if (!rooms.has('SENA-2026')) {
    rooms.set(
      'SENA-2026',
      hydrateRoom({
        roomCode: 'SENA-2026',
        fichaNumber: '2994510',
        programName: 'Análisis y Desarrollo de Software',
        instructorName: 'Instructor SENA',
      })
    );
    saveRoomsToDisk();
  }
}

function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}

function findRoomByCodeOrFicha(input: string): LiveRoomState | undefined {
  const norm = normalizeCode(input);
  const direct = rooms.get(norm);
  if (direct) return direct;
  const trimmed = input.trim();
  for (const room of rooms.values()) {
    if (room.fichaNumber.trim() === trimmed || normalizeCode(room.fichaNumber) === norm) {
      return room;
    }
  }
  return undefined;
}

function broadcastRoom(roomCode: string) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const instructorPayload = JSON.stringify({
    type: 'room:state',
    payload: room,
  } satisfies ServerToClientEvent);
  const apprenticePayload = JSON.stringify({
    type: 'room:state',
    payload: sanitizeRoomForApprentice(room),
  } satisfies ServerToClientEvent);

  for (const client of clients) {
    if (client.roomCode === roomCode && client.ws.readyState === WebSocket.OPEN) {
      client.ws.send(client.role === 'instructor' ? instructorPayload : apprenticePayload);
    }
  }
}

function sendError(ws: WebSocket, message: string) {
  if (ws.readyState === WebSocket.OPEN) {
    const evt: ServerToClientEvent = { type: 'room:error', payload: { message } };
    ws.send(JSON.stringify(evt));
  }
}

function findPrompt(roomCode: string, promptId: string): LivePromptTemplate | null {
  const builtIn = LIVE_PROMPT_TEMPLATES.find((p) => p.id === promptId);
  if (builtIn) return builtIn;
  const customList = roomCustomPrompts.get(roomCode) ?? [];
  return customList.find((p) => p.id === promptId) ?? null;
}

function computeRoomSummary(room: LiveRoomState): RoomSummary {
  const evals = room.evaluations;
  const evaluationsCount = evals.length;
  const avgPercentage =
    evaluationsCount > 0
      ? Math.round(evals.reduce((acc, e) => acc + e.percentage, 0) / evaluationsCount)
      : null;
  const avgPoints =
    evaluationsCount > 0
      ? Math.round(evals.reduce((acc, e) => acc + e.points, 0) / evaluationsCount)
      : null;

  let weakestAxis: ThematicAxis | null = null;
  if (evaluationsCount > 0) {
    const totals: Record<ThematicAxis, { correct: number; total: number }> = {
      identidad: { correct: 0, total: 0 },
      derechos_deberes: { correct: 0, total: 0 },
      prohibiciones_faltas: { correct: 0, total: 0 },
      etapa_productiva: { correct: 0, total: 0 },
    };
    for (const ev of evals) {
      (Object.keys(totals) as ThematicAxis[]).forEach((ax) => {
        const b = ev.axisBreakdown?.[ax];
        if (b) {
          totals[ax].correct += b.correct;
          totals[ax].total += b.total;
        }
      });
    }
    let lowestRate = 2;
    (Object.keys(totals) as ThematicAxis[]).forEach((ax) => {
      const t = totals[ax];
      const rate = t.total > 0 ? t.correct / t.total : 1;
      if (rate < lowestRate) {
        lowestRate = rate;
        weakestAxis = ax;
      }
    });
  }

  return {
    roomCode: room.roomCode,
    fichaNumber: room.fichaNumber,
    programName: room.programName,
    instructorName: room.instructorName,
    archived: room.archived,
    registeredCount: room.registry.length,
    evaluationsCount,
    avgPercentage,
    avgPoints,
    weakestAxis,
    connectedCount: room.participants.filter((p) => p.connected).length,
    createdAt: room.createdAt,
  };
}

function isPrivateHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h === '::1' || h.endsWith('.local')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  const m = /^172\.(\d+)\./.exec(h);
  if (m) {
    const second = Number(m[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function sanitizeAndNormalizeVideoUrl(rawUrl: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: true, url: '' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'La URL del video no tiene un formato válido.' };
  }
  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Solo se permiten enlaces seguros con protocolo https://.' };
  }
  if (isPrivateHost(parsed.hostname)) {
    return { ok: false, error: 'El dominio del enlace no está permitido.' };
  }

  const host = parsed.hostname.toLowerCase();
  // Normalize YouTube links cleanly to privacy-enhanced embed URL
  if (host === 'youtu.be') {
    const id = parsed.pathname.replace(/^\//, '').split('/')[0];
    if (!id || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) {
      return { ok: false, error: 'Identificador de video de YouTube inválido.' };
    }
    return { ok: true, url: `https://www.youtube-nocookie.com/embed/${id}` };
  }
  if (
    host === 'youtube.com' ||
    host === 'www.youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com' ||
    host === 'www.youtube-nocookie.com'
  ) {
    let videoId = parsed.searchParams.get('v') || '';
    if (!videoId && parsed.pathname.startsWith('/embed/')) {
      videoId = parsed.pathname.replace('/embed/', '').split('/')[0];
    }
    if (!videoId && parsed.pathname.startsWith('/shorts/')) {
      videoId = parsed.pathname.replace('/shorts/', '').split('/')[0];
    }
    if (!videoId || !/^[A-Za-z0-9_-]{6,20}$/.test(videoId)) {
      return { ok: false, error: 'No se pudo identificar el video de YouTube en el enlace.' };
    }
    return { ok: true, url: `https://www.youtube-nocookie.com/embed/${videoId}` };
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const segs = parsed.pathname.split('/').filter(Boolean);
    const id = segs[segs.length - 1];
    if (!id || !/^\d{4,15}$/.test(id)) {
      return { ok: false, error: 'Identificador de video de Vimeo inválido.' };
    }
    return { ok: true, url: `https://player.vimeo.com/video/${id}` };
  }

  // Allow direct HTTPS .mp4 / .webm files
  if (/\.(mp4|webm)(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
    return { ok: true, url: parsed.toString() };
  }

  return {
    ok: false,
    error: 'Usa un enlace de YouTube, Vimeo o un archivo directo .mp4/.webm con https://.',
  };
}

function gradeEvaluationServer(answers: Record<string, string>) {
  const breakdown: Record<ThematicAxis, { correct: number; total: number }> = {
    identidad: { correct: 0, total: 0 },
    derechos_deberes: { correct: 0, total: 0 },
    prohibiciones_faltas: { correct: 0, total: 0 },
    etapa_productiva: { correct: 0, total: 0 },
  };

  let score = 0;
  let points = 0;
  let streak = 0;
  let maxStreak = 0;

  for (const q of QUIZ_QUESTIONS) {
    breakdown[q.axis].total += 1;
    const picked = typeof answers[q.id] === 'string' ? answers[q.id] : '';
    if (picked === q.correctOptionId) {
      score += 1;
      streak += 1;
      if (streak > maxStreak) maxStreak = streak;
      points += 100 + (streak - 1) * 25;
      breakdown[q.axis].correct += 1;
    } else {
      streak = 0;
    }
  }

  const totalQuestions = QUIZ_QUESTIONS.length;
  const percentage = Math.round((score / totalQuestions) * 100);

  let weakestAxis: ThematicAxis = 'identidad';
  let lowestRate = 2;
  (Object.keys(breakdown) as ThematicAxis[]).forEach((axis) => {
    const item = breakdown[axis];
    const rate = item.total > 0 ? item.correct / item.total : 1;
    if (rate < lowestRate) {
      lowestRate = rate;
      weakestAxis = axis;
    }
  });

  const badges: BadgeId[] = [];
  if (breakdown.identidad.total > 0 && breakdown.identidad.correct === breakdown.identidad.total) {
    badges.push('identidad_tricolor');
  }
  if (
    breakdown.derechos_deberes.correct === breakdown.derechos_deberes.total &&
    breakdown.prohibiciones_faltas.correct === breakdown.prohibiciones_faltas.total
  ) {
    badges.push('guardian_reglamento');
  }
  if (
    breakdown.etapa_productiva.total > 0 &&
    breakdown.etapa_productiva.correct === breakdown.etapa_productiva.total
  ) {
    badges.push('rumbo_productivo');
  }
  if (maxStreak >= 4) {
    badges.push('racha_imparable');
  }
  if (percentage >= 85) {
    badges.push('excelencia_sena');
  }

  return {
    score,
    totalQuestions,
    percentage,
    points,
    maxStreak,
    badges,
    axisBreakdown: breakdown,
    weakestAxis,
  };
}

function upsertApprenticeRegistry(
  room: LiveRoomState,
  fullName: string,
  documentNumber: string
): ApprenticeRegistryEntry {
  const cleanName = fullName.trim().slice(0, 80);
  const cleanDoc = documentNumber.trim().slice(0, 24);
  const now = Date.now();

  const existing = room.registry.find(
    (entry) =>
      (cleanDoc && entry.documentNumber.toLowerCase() === cleanDoc.toLowerCase()) ||
      (!cleanDoc && entry.fullName.toLowerCase() === cleanName.toLowerCase())
  );

  if (existing) {
    existing.fullName = cleanName;
    if (cleanDoc) existing.documentNumber = cleanDoc;
    existing.lastSeenAt = now;
    existing.visitsCount += 1;
    return existing;
  }

  const created: ApprenticeRegistryEntry = {
    id: `reg-${now}-${Math.random().toString(36).slice(2, 7)}`,
    fullName: cleanName,
    documentNumber: cleanDoc || 'Sin documento',
    fichaCode: room.fichaNumber,
    firstSeenAt: now,
    lastSeenAt: now,
    visitsCount: 1,
    evaluationsCount: 0,
    bestPercentage: 0,
    bestPoints: 0,
    maxStreak: 0,
    badges: [],
  };
  room.registry.unshift(created);
  return created;
}

async function startServer() {
  loadRoomsFromDisk();

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.post('/api/instructor/login', (req, res) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');

    const expectedUser = (process.env.INSTRUCTOR_USERNAME || '').trim() || 'SENA';
    const expectedPass = (process.env.INSTRUCTOR_PASSWORD || '').trim() || '123';

    if (
      !username ||
      !password ||
      !timingSafeEqualStr(username.toUpperCase(), expectedUser.toUpperCase()) ||
      !timingSafeEqualStr(password, expectedPass)
    ) {
      res.status(401).json({
        error: 'Usuario o contraseña incorrectos. Verifica tus credenciales de instructor.',
      });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const session: InstructorSessionEntry = {
      username: expectedUser,
      instructorName: 'Instructor SENA',
      createdAt: now,
      expiresAt: now + SESSION_TTL_MS,
    };
    instructorSessions.set(token, session);

    res.json({
      token,
      username: session.username,
      instructorName: session.instructorName,
    });
  });

  app.post('/api/instructor/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      instructorSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/instructor/session', (req, res) => {
    const token = extractBearerToken(req);
    const session = isValidInstructorToken(token);
    if (!session) {
      res.status(401).json({ authenticated: false });
      return;
    }
    res.json({
      authenticated: true,
      username: session.username,
      instructorName: session.instructorName,
    });
  });

  app.get('/api/rooms', (_req, res) => {
    const summaries = Array.from(rooms.values())
      .map(computeRoomSummary)
      .sort((a, b) => Number(a.archived) - Number(b.archived) || b.createdAt - a.createdAt);
    res.json(summaries);
  });

  app.get('/api/rooms/:code', (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Sala o Ficha no encontrada.' });
      return;
    }
    const isInstructor = Boolean(isValidInstructorToken(extractBearerToken(req)));
    res.json(isInstructor ? room : sanitizeRoomForApprentice(room));
  });

  app.post('/api/rooms', requireInstructorAuth, (req, res) => {
    const { roomCode, fichaNumber, programName, instructorName } = req.body ?? {};
    const code = normalizeCode(String(roomCode || fichaNumber || ''));
    if (!code || code.length < 3) {
      res
        .status(400)
        .json({ error: 'Ingresa un código de sala o Ficha válido (mínimo 3 caracteres).' });
      return;
    }

    const existing = rooms.get(code);
    if (existing) {
      existing.fichaNumber = String(fichaNumber || existing.fichaNumber).trim().slice(0, 30);
      existing.programName = String(programName || existing.programName).trim().slice(0, 120);
      existing.instructorName = String(instructorName || existing.instructorName)
        .trim()
        .slice(0, 80);
      saveRoomsToDisk();
      broadcastRoom(code);
      res.json(existing);
      return;
    }

    const created = hydrateRoom({
      roomCode: code,
      fichaNumber: String(fichaNumber || code).trim().slice(0, 30),
      programName: String(programName || 'Formación Titulada SENA').trim().slice(0, 120),
      instructorName: String(instructorName || 'Instructor SENA').trim().slice(0, 80),
      createdAt: Date.now(),
    });
    rooms.set(code, created);
    saveRoomsToDisk();
    res.status(201).json(created);
  });

  app.patch('/api/rooms/:code/status', requireInstructorAuth, (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Ficha no encontrada.' });
      return;
    }
    room.archived = Boolean(req.body?.archived);
    saveRoomsToDisk();
    broadcastRoom(room.roomCode);
    res.json(room);
  });

  app.post('/api/rooms/:code/register', (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).json({
        error: 'La Ficha o sala ingresada no está registrada. Verifica el código con tu instructor.',
      });
      return;
    }
    const fullName = String(req.body?.fullName || '').trim();
    const documentNumber = String(req.body?.documentNumber || '').trim();

    if (fullName.length < 3 || documentNumber.length < 4) {
      res.status(400).json({
        error: 'Ingresa tu nombre completo y número de documento válido (mínimo 4 caracteres).',
      });
      return;
    }

    const entry = upsertApprenticeRegistry(room, fullName, documentNumber);
    saveRoomsToDisk();
    broadcastRoom(room.roomCode);
    res.status(201).json({
      profile: {
        id: entry.id,
        fullName: entry.fullName,
        documentNumber: entry.documentNumber,
        fichaCode: room.fichaNumber,
        roomCode: room.roomCode,
      },
      room,
    });
  });

  app.put('/api/rooms/:code/media', requireInstructorAuth, (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).json({ error: 'Ficha no encontrada.' });
      return;
    }
    const slot = req.body?.slot === 'presentacion' ? 'presentacion' : req.body?.slot === 'himno' ? 'himno' : null;
    if (!slot) {
      res.status(400).json({ error: 'Slot audiovisual inválido.' });
      return;
    }

    const rawUrl = String(req.body?.url || '');
    const title = String(req.body?.title || room.media[slot].title).trim().slice(0, 120);
    const checked = sanitizeAndNormalizeVideoUrl(rawUrl);
    if (!checked.ok) {
      res.status(400).json({ error: checked.error });
      return;
    }

    room.media[slot] = {
      slot,
      title: title || room.media[slot].title,
      sourceType: checked.url ? 'url' : 'none',
      url: checked.url,
      updatedAt: Date.now(),
    };
    saveRoomsToDisk();
    broadcastRoom(room.roomCode);
    res.json(room.media[slot]);
  });

  app.post(
    '/api/rooms/:code/media/:slot/upload',
    requireInstructorAuth,
    express.raw({ type: ['video/mp4', 'application/octet-stream'], limit: '50mb' }),
    (req, res) => {
      const room = findRoomByCodeOrFicha(req.params.code);
      if (!room) {
        res.status(404).json({ error: 'Ficha no encontrada.' });
        return;
      }
      const slot =
        req.params.slot === 'presentacion'
          ? 'presentacion'
          : req.params.slot === 'himno'
            ? 'himno'
            : null;
      if (!slot) {
        res.status(400).json({ error: 'Slot audiovisual inválido.' });
        return;
      }

      const buf = req.body as Buffer;
      if (!Buffer.isBuffer(buf) || buf.length < 64) {
        res.status(400).json({ error: 'El archivo MP4 está vacío o es inválido.' });
        return;
      }
      // Verify MP4 container signature (ftyp at bytes 4..7)
      const ftyp = buf.subarray(4, 8).toString('ascii');
      if (ftyp !== 'ftyp') {
        res.status(400).json({ error: 'Solo se permiten archivos de video en formato MP4 válido.' });
        return;
      }

      ensureDataDirs();
      const safeFileName = `${room.roomCode}-${slot}-${Date.now()}.mp4`;
      const targetPath = path.resolve(MEDIA_DIR, safeFileName);
      if (!targetPath.startsWith(MEDIA_DIR + path.sep)) {
        res.status(400).json({ error: 'Ruta de archivo inválida.' });
        return;
      }

      // Remove old local MP4 for this slot if present
      const prevUrl = room.media[slot]?.url || '';
      if (prevUrl.startsWith('/api/media/')) {
        const prevName = path.basename(prevUrl);
        const prevPath = path.resolve(MEDIA_DIR, prevName);
        if (prevPath.startsWith(MEDIA_DIR + path.sep) && fs.existsSync(prevPath)) {
          fs.unlinkSync(prevPath);
        }
      }

      fs.writeFileSync(targetPath, buf);
      room.media[slot] = {
        slot,
        title:
          slot === 'himno'
            ? 'Himno del SENA (Video MP4)'
            : 'Presentación Institucional SENA (Video MP4)',
        sourceType: 'mp4',
        url: `/api/media/${safeFileName}`,
        updatedAt: Date.now(),
      };
      saveRoomsToDisk();
      broadcastRoom(room.roomCode);
      res.status(201).json(room.media[slot]);
    }
  );

  app.get('/api/media/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!/^[A-Z0-9-]+-(himno|presentacion)-\d+\.mp4$/.test(filename)) {
      res.status(400).send('Nombre de archivo inválido.');
      return;
    }
    const targetPath = path.resolve(MEDIA_DIR, filename);
    if (!targetPath.startsWith(MEDIA_DIR + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).send('Archivo no encontrado.');
      return;
    }
    res.sendFile(targetPath);
  });

  app.post('/api/evaluations', (req, res) => {
    const body = req.body ?? {};
    const room = findRoomByCodeOrFicha(String(body.roomCode || 'SENA-2026')) ?? rooms.get('SENA-2026');
    if (!room) {
      res.status(404).json({ error: 'Sala de evaluación no disponible.' });
      return;
    }

    const apprenticeName = String(body.apprenticeName || '').trim();
    const documentNumber = String(body.documentNumber || '').trim();
    if (!apprenticeName) {
      res.status(400).json({ error: 'El nombre del aprendiz es obligatorio.' });
      return;
    }

    const registryEntry = upsertApprenticeRegistry(room, apprenticeName, documentNumber);
    const answers =
      body.answers && typeof body.answers === 'object' ? (body.answers as Record<string, string>) : {};
    const graded = gradeEvaluationServer(answers);

    const submission: EvaluationSubmission = {
      id: `eval-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      apprenticeId: registryEntry.id,
      apprenticeName: registryEntry.fullName,
      documentNumber: registryEntry.documentNumber,
      fichaCode: room.fichaNumber,
      score: graded.score,
      totalQuestions: graded.totalQuestions,
      percentage: graded.percentage,
      points: graded.points,
      maxStreak: graded.maxStreak,
      badges: graded.badges,
      axisBreakdown: graded.axisBreakdown,
      weakestAxis: graded.weakestAxis,
      submittedAt: Date.now(),
    };

    room.evaluations.unshift(submission);

    // Update registry best records & unlocked badges
    registryEntry.evaluationsCount += 1;
    registryEntry.lastSeenAt = submission.submittedAt;
    if (submission.percentage > registryEntry.bestPercentage) {
      registryEntry.bestPercentage = submission.percentage;
    }
    if (submission.points > registryEntry.bestPoints) {
      registryEntry.bestPoints = submission.points;
    }
    if (submission.maxStreak > registryEntry.maxStreak) {
      registryEntry.maxStreak = submission.maxStreak;
    }
    const badgeSet = new Set<BadgeId>([...registryEntry.badges, ...submission.badges]);
    registryEntry.badges = Array.from(badgeSet);

    saveRoomsToDisk();
    broadcastRoom(room.roomCode);
    res.status(201).json(submission);
  });

  app.get('/api/rooms/:code/backup', requireInstructorAuth, (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).send('Ficha no encontrada');
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="respaldo-ficha-${room.fichaNumber}.json"`
    );
    res.send(JSON.stringify(room, null, 2));
  });

  app.get('/api/rooms/:code/export', requireInstructorAuth, (req, res) => {
    const room = findRoomByCodeOrFicha(req.params.code);
    if (!room) {
      res.status(404).send('Sala no encontrada');
      return;
    }

    const escapeCsv = (val: string | number) => {
      const str = String(val ?? '');
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Tipo Registro',
      'Aprendiz',
      'Documento',
      'Ficha',
      'Visitas',
      'Primer Ingreso',
      'Último Acceso',
      'Puntaje (%)',
      'Aciertos',
      'Puntos Gamificados',
      'Racha Máxima',
      'Insignias',
      'Eje a Reforzar',
    ];

    const evalRows = room.evaluations.map((ev) => [
      escapeCsv('Evaluación'),
      escapeCsv(ev.apprenticeName),
      escapeCsv(ev.documentNumber),
      escapeCsv(ev.fichaCode),
      '',
      '',
      escapeCsv(new Date(ev.submittedAt).toLocaleString('es-CO')),
      ev.percentage,
      escapeCsv(`${ev.score}/${ev.totalQuestions}`),
      ev.points,
      ev.maxStreak,
      escapeCsv(ev.badges.join(' | ')),
      escapeCsv(ev.weakestAxis),
    ]);

    const regRows = room.registry.map((reg) => [
      escapeCsv('Ingreso Aprendiz'),
      escapeCsv(reg.fullName),
      escapeCsv(reg.documentNumber),
      escapeCsv(reg.fichaCode),
      reg.visitsCount,
      escapeCsv(new Date(reg.firstSeenAt).toLocaleString('es-CO')),
      escapeCsv(new Date(reg.lastSeenAt).toLocaleString('es-CO')),
      reg.bestPercentage,
      '',
      reg.bestPoints,
      reg.maxStreak,
      escapeCsv(reg.badges.join(' | ')),
      '',
    ]);

    const csv = ['\uFEFF' + headers.join(','), ...regRows.map((r) => r.join(',')), ...evalRows.map((r) => r.join(','))].join(
      '\n'
    );
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="reporte-induccion-ficha-${room.fichaNumber}.csv"`
    );
    res.send(csv);
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let socketMeta: RoomSocketMeta | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const { type, payload } = msg ?? {};

        if (type === 'room:join') {
          const room = findRoomByCodeOrFicha(String(payload?.roomCode || 'SENA-2026'));
          if (!room) {
            sendError(
              ws,
              `La sala o Ficha "${String(payload?.roomCode || '')}" no existe. Pide al instructor que la active primero.`
            );
            return;
          }

          if (socketMeta) {
            clients.delete(socketMeta);
          }

          const role: 'instructor' | 'apprentice' =
            payload?.role === 'instructor' ? 'instructor' : 'apprentice';
          const instructorToken =
            typeof payload?.instructorToken === 'string' ? payload.instructorToken : undefined;

          if (role === 'instructor' && !isValidInstructorToken(instructorToken)) {
            sendError(ws, 'Sesión de instructor no válida o expirada. Vuelve a iniciar sesión.');
            return;
          }

          const participantId =
            role === 'apprentice' ? String(payload?.participantId || `apr-${Date.now()}`) : undefined;

          socketMeta = {
            ws,
            roomCode: room.roomCode,
            role,
            participantId,
            instructorToken: role === 'instructor' ? instructorToken : undefined,
          };
          clients.add(socketMeta);

          if (role === 'apprentice' && participantId) {
            const cleanName = String(payload?.name || 'Aprendiz').trim().slice(0, 60);
            const cleanDoc = String(payload?.documentLast4 || '0000').trim().slice(0, 24);
            const existing = room.participants.find((p) => p.id === participantId);
            if (existing) {
              existing.name = cleanName;
              existing.documentLast4 = cleanDoc.slice(-4);
              existing.connected = true;
            } else {
              const newParticipant: LiveParticipant = {
                id: participantId,
                name: cleanName,
                documentLast4: cleanDoc.slice(-4),
                connected: true,
                joinedAt: Date.now(),
                responsesCount: 0,
                correctCount: 0,
              };
              room.participants.push(newParticipant);
            }
            if (cleanName && cleanName !== 'Aprendiz') {
              upsertApprenticeRegistry(room, cleanName, cleanDoc);
              saveRoomsToDisk();
            }
          }

          broadcastRoom(room.roomCode);
          return;
        }

        if (type === 'instructor:set_prompt') {
          if (
            socketMeta?.role !== 'instructor' ||
            !isValidInstructorToken(socketMeta.instructorToken)
          ) {
            sendError(ws, 'Acción reservada para instructores autenticados.');
            return;
          }
          const room = findRoomByCodeOrFicha(String(payload?.roomCode || ''));
          if (!room) return;

          if (payload?.customPrompt) {
            const custom: LivePromptTemplate = {
              ...payload.customPrompt,
              id: `custom-${Date.now()}`,
            };
            const list = roomCustomPrompts.get(room.roomCode) ?? [];
            list.push(custom);
            roomCustomPrompts.set(room.roomCode, list);
            room.activePromptId = custom.id;
            room.activePrompt = custom;
            room.revealAnswer = false;
          } else {
            const promptId = String(payload?.promptId || '');
            const prompt = findPrompt(room.roomCode, promptId);
            if (!prompt) return;
            room.activePromptId = prompt.id;
            room.activePrompt = prompt;
            room.revealAnswer = false;
          }

          saveRoomsToDisk();
          broadcastRoom(room.roomCode);
          return;
        }

        if (type === 'instructor:toggle_reveal') {
          if (
            socketMeta?.role !== 'instructor' ||
            !isValidInstructorToken(socketMeta.instructorToken)
          ) {
            sendError(ws, 'Acción reservada para instructores autenticados.');
            return;
          }
          const room = findRoomByCodeOrFicha(String(payload?.roomCode || ''));
          if (!room) return;
          room.revealAnswer = Boolean(payload?.reveal);
          saveRoomsToDisk();
          broadcastRoom(room.roomCode);
          return;
        }

        if (type === 'instructor:clear_prompt') {
          if (
            socketMeta?.role !== 'instructor' ||
            !isValidInstructorToken(socketMeta.instructorToken)
          ) {
            sendError(ws, 'Acción reservada para instructores autenticados.');
            return;
          }
          const room = findRoomByCodeOrFicha(String(payload?.roomCode || ''));
          if (!room) return;
          room.activePromptId = null;
          room.activePrompt = null;
          room.revealAnswer = false;
          saveRoomsToDisk();
          broadcastRoom(room.roomCode);
          return;
        }

        if (type === 'apprentice:submit_response') {
          const room = findRoomByCodeOrFicha(String(payload?.roomCode || ''));
          if (!room || !room.activePrompt) return;

          const prompt = room.activePrompt;
          const promptId = String(payload?.promptId || prompt.id);
          if (promptId !== prompt.id) return;

          const participantId = String(payload?.participantId || '');
          const participantName = String(payload?.participantName || 'Aprendiz').trim();
          const optionId = payload?.optionId ? String(payload.optionId) : undefined;
          const reflectionText = payload?.reflectionText
            ? String(payload.reflectionText).trim().slice(0, 280)
            : undefined;

          if (!participantId) return;

          const isCorrect =
            prompt.correctOptionId && optionId ? optionId === prompt.correctOptionId : undefined;

          const existingIdx = room.responses.findIndex(
            (r) => r.promptId === promptId && r.participantId === participantId
          );

          const responseObj: LiveResponse = {
            id:
              existingIdx >= 0
                ? room.responses[existingIdx].id
                : `resp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            promptId,
            participantId,
            participantName,
            optionId,
            reflectionText,
            isCorrect,
            submittedAt: Date.now(),
          };

          if (existingIdx >= 0) {
            room.responses[existingIdx] = responseObj;
          } else {
            room.responses.unshift(responseObj);
          }

          const participant = room.participants.find((p) => p.id === participantId);
          if (participant) {
            const userResponses = room.responses.filter((r) => r.participantId === participantId);
            participant.responsesCount = userResponses.length;
            participant.correctCount = userResponses.filter((r) => r.isCorrect === true).length;
          }

          saveRoomsToDisk();
          broadcastRoom(room.roomCode);
          return;
        }
      } catch (err) {
        console.error('WebSocket message error:', err);
      }
    });

    ws.on('close', () => {
      if (socketMeta) {
        clients.delete(socketMeta);
        const { roomCode, role, participantId } = socketMeta;
        if (role === 'apprentice' && participantId) {
          const stillConnected = Array.from(clients).some(
            (c) => c.roomCode === roomCode && c.participantId === participantId
          );
          if (!stillConnected) {
            const room = rooms.get(roomCode);
            const participant = room?.participants.find((p) => p.id === participantId);
            if (participant) {
              participant.connected = false;
              broadcastRoom(roomCode);
            }
          }
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`SENA Inducción Viva server running on http://localhost:${PORT}`);
  });
}

startServer();

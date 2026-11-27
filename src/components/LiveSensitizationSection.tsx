import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileJson,
  Radio,
  Send,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react';
import { AXIS_LABELS, LIVE_PROMPT_TEMPLATES, SENA_BADGES } from '../data/senaContent';
import {
  ApprenticeProfile,
  LivePromptTemplate,
  LiveRoomState,
  RoomSummary,
  ServerToClientEvent,
  ThematicAxis,
} from '../types/sena';
import { ApprenticeRegistrationBar } from './ApprenticeRegistrationBar';
import { SenaLogo } from './SenaLogo';

interface LiveSensitizationSectionProps {
  profile: ApprenticeProfile | null;
  initialRoomCode: string;
  lockedRole: 'instructor' | 'apprentice';
  instructorToken?: string | null;
  onRoomCodeChange?: (code: string) => void;
  onProfileRegistered: (profile: ApprenticeProfile) => void;
  onClearProfile: () => void;
}

function getParticipantId(): string {
  const key = 'sena_induccion_participant_id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = `apr-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(key, id);
  }
  return id;
}

export function LiveSensitizationSection({
  profile,
  initialRoomCode,
  lockedRole,
  instructorToken = null,
  onRoomCodeChange,
  onProfileRegistered,
  onClearProfile,
}: LiveSensitizationSectionProps) {
  const role = lockedRole;
  const [activeRoomCode, setActiveRoomCode] = useState(
    profile?.roomCode || initialRoomCode || 'SENA-2026'
  );
  const [roomCodeInput, setRoomCodeInput] = useState(
    profile?.roomCode || initialRoomCode || 'SENA-2026'
  );
  const [fichaNumber, setFichaNumber] = useState('2994510');
  const [programName, setProgramName] = useState('Análisis y Desarrollo de Software');
  const [instructorName, setInstructorName] = useState('Instructor SENA');
  const [roomsList, setRoomsList] = useState<RoomSummary[]>([]);
  const [instructorSubTab, setInstructorSubTab] = useState<
    'directory' | 'leaderboard' | 'analytics' | 'cohorts'
  >('directory');

  // WebSocket & Room state
  const [wsConnected, setWsConnected] = useState(false);
  const [roomState, setRoomState] = useState<LiveRoomState | null>(null);
  const [wsError, setWsError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [roomStatusMsg, setRoomStatusMsg] = useState<string | null>(null);

  // Apprentice active submission state
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [reflectionInput, setReflectionInput] = useState('');

  // Custom prompt builder (instructor)
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customQuestion, setCustomQuestion] = useState('');
  const [customKind, setCustomKind] = useState<'poll' | 'reflection'>('reflection');
  const [customAxis, setCustomAxis] = useState<ThematicAxis>('derechos_deberes');
  const [customOptA, setCustomOptA] = useState('');
  const [customOptB, setCustomOptB] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const participantIdRef = useRef<string>(getParticipantId());

  const shouldConnect = (role === 'instructor' && Boolean(instructorToken)) || Boolean(profile);

  async function refreshRoomsList() {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return;
      const list = (await res.json()) as RoomSummary[];
      setRoomsList(list);
    } catch {
      // silent fallback
    }
  }

  useEffect(() => {
    refreshRoomsList();
  }, [roomState?.evaluations.length, roomState?.registry.length, activeRoomCode]);

  useEffect(() => {
    if (profile && role === 'apprentice') {
      setActiveRoomCode(profile.roomCode);
      setRoomCodeInput(profile.roomCode);
    }
  }, [profile, role]);

  useEffect(() => {
    if (!shouldConnect) {
      wsRef.current?.close();
      wsRef.current = null;
      setWsConnected(false);
      return;
    }

    let cancelled = false;
    let reconnectTimer: number | null = null;

    function connect() {
      if (cancelled) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        setWsConnected(true);
        setWsError(null);
        ws.send(
          JSON.stringify({
            type: 'room:join',
            payload: {
              roomCode: activeRoomCode,
              role,
              instructorToken: role === 'instructor' ? instructorToken : undefined,
              participantId: participantIdRef.current,
              name: profile?.fullName || 'Aprendiz',
              documentLast4: profile?.documentNumber || '0000',
            },
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as ServerToClientEvent;
          if (msg.type === 'room:state') {
            setRoomState(msg.payload);
            setWsError(null);
          } else if (msg.type === 'room:error') {
            setWsError(msg.payload.message);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsConnected(false);
        reconnectTimer = window.setTimeout(connect, 1800);
      };

      ws.onerror = () => {
        setWsConnected(false);
      };
    }

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [shouldConnect, activeRoomCode, role, profile, instructorToken]);

  useEffect(() => {
    setSelectedOptionId('');
    setReflectionInput('');
  }, [roomState?.activePromptId]);

  function sendWs(type: string, payload: Record<string, unknown>) {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
    }
  }

  function selectExistingRoom(summary: RoomSummary) {
    setActiveRoomCode(summary.roomCode);
    setRoomCodeInput(summary.roomCode);
    setFichaNumber(summary.fichaNumber);
    setProgramName(summary.programName);
    setInstructorName(summary.instructorName);
    onRoomCodeChange?.(summary.roomCode);
    setRoomStatusMsg(null);
  }

  async function handleCreateOrUpdateRoom(e: React.FormEvent) {
    e.preventDefault();
    setRoomStatusMsg(null);
    setWsError(null);
    const cleanCode = roomCodeInput.trim().toUpperCase();
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (instructorToken) {
        headers.Authorization = `Bearer ${instructorToken}`;
      }
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          roomCode: cleanCode,
          fichaNumber: fichaNumber.trim(),
          programName: programName.trim(),
          instructorName: instructorName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setWsError(data.error || 'No se pudo configurar la sala.');
        return;
      }
      setActiveRoomCode(data.roomCode);
      setRoomCodeInput(data.roomCode);
      onRoomCodeChange?.(data.roomCode);
      setRoomState(data);
      setRoomStatusMsg(`Sala ${data.roomCode} activa para la Ficha ${data.fichaNumber}.`);
      sendWs('room:join', {
        roomCode: data.roomCode,
        role: 'instructor',
        instructorToken,
      });
      refreshRoomsList();
    } catch {
      setWsError('Error de red al guardar la sala.');
    }
  }

  async function handleToggleArchive(targetCode: string, nextArchived: boolean) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (instructorToken) {
        headers.Authorization = `Bearer ${instructorToken}`;
      }
      const res = await fetch(`/api/rooms/${encodeURIComponent(targetCode)}/status`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ archived: nextArchived }),
      });
      if (res.ok) {
        refreshRoomsList();
        if (targetCode === activeRoomCode) {
          const updated = (await res.json()) as LiveRoomState;
          setRoomState(updated);
        }
      }
    } catch {
      // silent
    }
  }

  async function handleAuthenticatedDownload(type: 'backup' | 'export') {
    if (!instructorToken) return;
    setWsError(null);
    const endpoint =
      type === 'backup'
        ? `/api/rooms/${encodeURIComponent(activeRoomCode)}/backup`
        : `/api/rooms/${encodeURIComponent(activeRoomCode)}/export`;
    const fallbackName =
      type === 'backup'
        ? `respaldo-ficha-${roomState?.fichaNumber || activeRoomCode}.json`
        : `reporte-induccion-ficha-${roomState?.fichaNumber || activeRoomCode}.csv`;

    try {
      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${instructorToken}` },
      });
      if (!res.ok) {
        setWsError('No se pudo descargar el reporte. Verifica tu sesión de instructor.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setWsError('Error de red al descargar el respaldo.');
    }
  }

  function handleCopyJoinLink() {
    const url = `${window.location.origin}/?modo=envivo&rol=aprendiz&sala=${encodeURIComponent(
      activeRoomCode
    )}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    });
  }

  function handleLaunchCustomPrompt(e: React.FormEvent) {
    e.preventDefault();
    if (!customTitle.trim() || !customQuestion.trim()) return;
    const customPrompt: Omit<LivePromptTemplate, 'id'> = {
      kind: customKind,
      axis: customAxis,
      axisLabel: AXIS_LABELS[customAxis],
      title: customTitle.trim(),
      question: customQuestion.trim(),
      normativeRef: 'Sensibilización en vivo del Instructor',
      ...(customKind === 'poll'
        ? {
            options: [
              { id: 'a', text: customOptA.trim() || 'De acuerdo / Aplica' },
              { id: 'b', text: customOptB.trim() || 'En desacuerdo / Requiere ajuste' },
            ],
          }
        : {}),
    };

    sendWs('instructor:set_prompt', {
      roomCode: activeRoomCode,
      customPrompt,
    });

    setShowCustomBuilder(false);
    setCustomTitle('');
    setCustomQuestion('');
    setCustomOptA('');
    setCustomOptB('');
  }

  function handleApprenticeSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!roomState?.activePrompt || !profile) return;
    if (roomState.activePrompt.kind === 'reflection') {
      if (!reflectionInput.trim()) return;
      sendWs('apprentice:submit_response', {
        roomCode: activeRoomCode,
        promptId: roomState.activePrompt.id,
        participantId: participantIdRef.current,
        participantName: profile.fullName,
        reflectionText: reflectionInput.trim(),
      });
    } else {
      if (!selectedOptionId) return;
      sendWs('apprentice:submit_response', {
        roomCode: activeRoomCode,
        promptId: roomState.activePrompt.id,
        participantId: participantIdRef.current,
        participantName: profile.fullName,
        optionId: selectedOptionId,
      });
    }
  }

  const activePrompt = roomState?.activePrompt ?? null;
  const activePromptResponses = useMemo(() => {
    if (!roomState || !activePrompt) return [];
    return roomState.responses.filter((r) => r.promptId === activePrompt.id);
  }, [roomState, activePrompt]);

  const myCurrentResponse = useMemo(() => {
    return activePromptResponses.find((r) => r.participantId === participantIdRef.current);
  }, [activePromptResponses]);

  const connectedCount = useMemo(() => {
    return roomState?.participants.filter((p) => p.connected).length ?? 0;
  }, [roomState]);

  const cohortAxisSummary = useMemo(() => {
    const evals = roomState?.evaluations ?? [];
    const totals: Record<ThematicAxis, { correct: number; total: number }> = {
      identidad: { correct: 0, total: 0 },
      derechos_deberes: { correct: 0, total: 0 },
      prohibiciones_faltas: { correct: 0, total: 0 },
      etapa_productiva: { correct: 0, total: 0 },
    };

    for (const ev of evals) {
      (Object.keys(totals) as ThematicAxis[]).forEach((axis) => {
        const b = ev.axisBreakdown?.[axis];
        if (b) {
          totals[axis].correct += b.correct;
          totals[axis].total += b.total;
        }
      });
    }

    return (Object.keys(totals) as ThematicAxis[]).map((axis) => {
      const item = totals[axis];
      const pct = item.total > 0 ? Math.round((item.correct / item.total) * 100) : null;
      return {
        axis,
        label: AXIS_LABELS[axis],
        pct,
        correct: item.correct,
        total: item.total,
      };
    });
  }, [roomState?.evaluations]);

  const sortedLeaderboard = useMemo(() => {
    if (!roomState?.evaluations) return [];
    return [...roomState.evaluations].sort(
      (a, b) =>
        b.points - a.points || b.percentage - a.percentage || a.submittedAt - b.submittedAt
    );
  }, [roomState?.evaluations]);

  return (
    <section aria-labelledby="envivo-heading" className="space-y-8">
      <div className="border-b border-[#DDE5DF] dark:border-[#223329] pb-6">
        <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] tracking-wide mb-2">
          Módulo 04 · Gestión Multi-Ficha y Sensibilización en Vivo
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="envivo-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] text-balance"
            >
              {role === 'instructor'
                ? 'Panel del Instructor · Gestión Multi-Ficha y En Vivo'
                : 'Sensibilización en vivo para Aprendices'}
            </h2>
            <p className="mt-2.5 text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
              {role === 'instructor'
                ? 'Administra múltiples grupos de aprendices, consulta su historial de ingreso, tabla de posiciones gamificada y dirige dilemas en tiempo real.'
                : 'Participa en tiempo real en los dilemas y sondeos proyectados por tu instructor para tu Ficha.'}
            </p>
          </div>
          <div className="text-xs font-medium text-[#217300] dark:text-[#5CD629] shrink-0">
            {role === 'instructor' ? 'Vista exclusiva de Instructor' : 'Vista exclusiva de Aprendiz'}
          </div>
        </div>
      </div>

      {/* Real WebSocket Connection Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl px-5 py-3.5 transition-colors duration-300">
        <div className="flex items-center gap-3 text-sm">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              wsConnected ? 'bg-[#217300] dark:bg-[#5CD629]' : 'bg-[#D97706]'
            }`}
            aria-hidden="true"
          />
          <span className="font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
            {wsConnected
              ? `Conectado en tiempo real · Sala ${activeRoomCode}`
              : shouldConnect
                ? 'Sincronizando conexión en tiempo real...'
                : 'Registra tu ingreso para conectarte a la sala'}
          </span>
          {roomState && (
            <span className="hidden sm:inline text-xs text-[#4B5E53] dark:text-[#8FA598]">
              · Ficha {roomState.fichaNumber} · {roomState.programName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
          <span className="inline-flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#217300] dark:text-[#5CD629]" aria-hidden="true" />
            {connectedCount} en vivo
          </span>
          {roomState && (
            <>
              <span>{roomState.registry.length} registrados</span>
              <span>{roomState.evaluations.length} evaluaciones</span>
            </>
          )}
        </div>
      </div>

      {wsError && (
        <div
          role="alert"
          className="bg-[#FEF2F2] dark:bg-[#2C1215] border border-[#FECACA] dark:border-[#69262B] text-[#991B1B] dark:text-[#FCA5A5] rounded-xl px-5 py-3.5 text-sm"
        >
          {wsError}
        </div>
      )}

      {/* INSTRUCTOR VIEW */}
      {role === 'instructor' && (
        <div className="space-y-8">
          {/* Multi-Ficha Switcher & Configuration */}
          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 space-y-5 transition-colors duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <SenaLogo className="w-8 h-8 shrink-0 mt-0.5" decorative />
                <div>
                  <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                    Gestión Multi-Grupo (Fichas) y Respaldo
                  </h3>
                  <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
                    Cambia entre tus Fichas activas o crea una nueva sala sin mezclar los registros
                    de cada grupo.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyJoinLink}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check
                        className="w-3.5 h-3.5 text-[#217300] dark:text-[#5CD629]"
                        aria-hidden="true"
                      />
                      Enlace copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      Copiar enlace aprendiz
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleAuthenticatedDownload('backup')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                  Respaldo JSON
                </button>
                <button
                  type="button"
                  onClick={() => handleAuthenticatedDownload('export')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0F1F17] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#1D3529] dark:hover:bg-[#2C9604] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Descargar CSV
                </button>
              </div>
            </div>

            {/* Existing Fichas Selector Strip */}
            {roomsList.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] mr-1">
                  Fichas registradas:
                </span>
                {roomsList.map((r) => {
                  const selected = r.roomCode === activeRoomCode;
                  return (
                    <button
                      key={r.roomCode}
                      type="button"
                      onClick={() => selectExistingRoom(r)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                        selected
                          ? 'bg-[#1E6B00] dark:bg-[#247D00] text-white border-[#1E6B00] dark:border-[#247D00]'
                          : 'bg-[#F8FAF8] dark:bg-[#16241C] text-[#0F1F17] dark:text-[#EEF5F0] border-[#D4DFD7] dark:border-[#2A3F32] hover:border-[#217300]'
                      }`}
                    >
                      Ficha {r.fichaNumber} ({r.registeredCount} apr.)
                      {r.archived ? ' · Archivada' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <form
              onSubmit={handleCreateOrUpdateRoom}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end pt-2 border-t border-[#EDF2EE] dark:border-[#1E2E24]"
            >
              <div>
                <label className="block text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] mb-1">
                  Código Sala
                </label>
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 text-sm font-mono uppercase bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] mb-1">
                  N.º de Ficha
                </label>
                <input
                  type="text"
                  value={fichaNumber}
                  onChange={(e) => setFichaNumber(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] mb-1">
                  Programa de Formación
                </label>
                <input
                  type="text"
                  value={programName}
                  onChange={(e) => setProgramName(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Guardar / Crear Ficha
              </button>
            </form>

            {roomStatusMsg && (
              <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629]">
                {roomStatusMsg}
              </p>
            )}
          </div>

          {/* Live Prompt Launcher + Live Results Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 space-y-4 transition-colors duration-300">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  Cápsulas de Sensibilización
                </h3>
                <button
                  type="button"
                  onClick={() => setShowCustomBuilder((v) => !v)}
                  className="text-xs font-semibold text-[#217300] dark:text-[#5CD629] hover:text-[#155210] dark:hover:text-[#86EFAC] cursor-pointer whitespace-nowrap shrink-0"
                >
                  {showCustomBuilder ? 'Cerrar editor' : '+ Crear pregunta en vivo'}
                </button>
              </div>

              {showCustomBuilder && (
                <form
                  onSubmit={handleLaunchCustomPrompt}
                  className="p-4 bg-[#F8FAF8] dark:bg-[#16241C] border border-[#DDE5DF] dark:border-[#223329] rounded-lg space-y-3"
                >
                  <p className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                    Nueva dinámica instantánea para la Ficha
                  </p>
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Título breve (ej. Uso de EPP en taller)"
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                  />
                  <textarea
                    value={customQuestion}
                    onChange={(e) => setCustomQuestion(e.target.value)}
                    placeholder="Escribe el dilema o pregunta de reflexión..."
                    rows={2}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={customKind}
                      onChange={(e) =>
                        setCustomKind(e.target.value as 'poll' | 'reflection')
                      }
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                    >
                      <option value="reflection">Muro de reflexión</option>
                      <option value="poll">Sondeo A / B</option>
                    </select>
                    <select
                      value={customAxis}
                      onChange={(e) => setCustomAxis(e.target.value as ThematicAxis)}
                      className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                    >
                      {(Object.keys(AXIS_LABELS) as ThematicAxis[]).map((ax) => (
                        <option key={ax} value={ax}>
                          {AXIS_LABELS[ax]}
                        </option>
                      ))}
                    </select>
                  </div>
                  {customKind === 'poll' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={customOptA}
                        onChange={(e) => setCustomOptA(e.target.value)}
                        placeholder="Opción A"
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                      />
                      <input
                        type="text"
                        value={customOptB}
                        onChange={(e) => setCustomOptB(e.target.value)}
                        placeholder="Opción B"
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-md text-[#0F1F17] dark:text-[#EEF5F0]"
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2 text-xs font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-md hover:bg-[#155210] dark:hover:bg-[#2C9604] transition-colors cursor-pointer"
                  >
                    Enviar a todos los aprendices
                  </button>
                </form>
              )}

              <div className="space-y-2.5">
                {LIVE_PROMPT_TEMPLATES.map((tpl) => {
                  const isActive = roomState?.activePromptId === tpl.id;
                  return (
                    <div
                      key={tpl.id}
                      className={`border rounded-lg p-4 transition-colors ${
                        isActive
                          ? 'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D]'
                          : 'bg-white dark:bg-[#16241C] border-[#E6ECE7] dark:border-[#223329]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598] mb-1">
                        <span className="font-medium text-[#217300] dark:text-[#5CD629]">
                          {tpl.axisLabel}
                        </span>
                        <span>{tpl.kind === 'reflection' ? 'Muro abierto' : 'Selección'}</span>
                      </div>
                      <p className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        {tpl.title}
                      </p>
                      <p className="text-xs text-[#42554B] dark:text-[#C3D3C9] mt-1 line-clamp-2">
                        {tpl.question}
                      </p>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            sendWs('instructor:set_prompt', {
                              roomCode: activeRoomCode,
                              promptId: tpl.id,
                            })
                          }
                          className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isActive
                              ? 'bg-[#0F1F17] dark:bg-[#213328] text-white'
                              : 'bg-[#1E6B00] dark:bg-[#247D00] text-white hover:bg-[#155210] dark:hover:bg-[#2C9604]'
                          }`}
                        >
                          {isActive ? 'Activa ahora' : 'Proyectar en vivo'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 space-y-6 transition-colors duration-300">
              {activePrompt ? (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-[#EDF2EE] dark:border-[#1E2E24]">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598] mb-1">
                        <Radio
                          className="w-3.5 h-3.5 text-[#217300] dark:text-[#5CD629]"
                          aria-hidden="true"
                        />
                        <span className="font-medium text-[#217300] dark:text-[#5CD629]">
                          En emisión
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{activePrompt.axisLabel}</span>
                      </div>
                      <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        {activePrompt.title}
                      </h3>
                      <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] mt-1.5 leading-relaxed">
                        {activePrompt.question}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {activePrompt.kind !== 'reflection' && (
                        <button
                          type="button"
                          onClick={() =>
                            sendWs('instructor:toggle_reveal', {
                              roomCode: activeRoomCode,
                              reveal: !roomState?.revealAnswer,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {roomState?.revealAnswer ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              Ocultar norma
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              Revelar norma
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {activePrompt.kind === 'reflection' ? (
                    <div className="space-y-3">
                      <p className="text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                        {activePromptResponses.length} aportes recibidos en tiempo real
                      </p>
                      {activePromptResponses.length === 0 ? (
                        <div className="border border-dashed border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg p-8 text-center text-sm text-[#4B5E53] dark:text-[#8FA598]">
                          Esperando los compromisos de los aprendices desde la Vista Aprendiz.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto">
                          {activePromptResponses.map((resp) => (
                            <div
                              key={resp.id}
                              className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#E6ECE7] dark:border-[#223329] rounded-lg p-3.5"
                            >
                              <p className="text-xs font-semibold text-[#217300] dark:text-[#5CD629]">
                                {resp.participantName}
                              </p>
                              <p className="text-sm text-[#0F1F17] dark:text-[#EEF5F0] mt-1 leading-relaxed">
                                {resp.reflectionText}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                        Respuestas en tiempo real: {activePromptResponses.length}
                      </p>
                      <div className="space-y-3">
                        {(activePrompt.options ?? []).map((opt) => {
                          const count = activePromptResponses.filter(
                            (r) => r.optionId === opt.id
                          ).length;
                          const pct =
                            activePromptResponses.length > 0
                              ? Math.round((count / activePromptResponses.length) * 100)
                              : 0;
                          const isCorrect =
                            roomState?.revealAnswer && activePrompt.correctOptionId === opt.id;

                          return (
                            <div
                              key={opt.id}
                              className={`border rounded-lg p-4 space-y-2 ${
                                isCorrect
                                  ? 'bg-[#EDF7EE] dark:bg-[#102916] border-[#217300] dark:border-[#49B81D]'
                                  : 'bg-[#FCFEFC] dark:bg-[#16241C] border-[#E6ECE7] dark:border-[#223329]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-4 text-sm">
                                <span className="font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                                  <span className="font-mono text-xs uppercase text-[#4B5E53] dark:text-[#8FA598] mr-2">
                                    {opt.id}.
                                  </span>
                                  {opt.text}
                                </span>
                                <span className="font-mono text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums shrink-0">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className="w-full h-2 bg-[#EEF3EF] dark:bg-[#0D1712] rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-200 ${
                                    isCorrect
                                      ? 'bg-[#217300] dark:bg-[#49B81D]'
                                      : 'bg-[#00324D] dark:bg-[#38BDF8]'
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {roomState?.revealAnswer && activePrompt.explanation && (
                        <div className="bg-[#EDF7EE] dark:bg-[#102916] border border-[#B8D7BC] dark:border-[#235930] rounded-lg p-4 text-sm text-[#144312] dark:text-[#A7F3B5]">
                          <p className="font-semibold">
                            Retroalimentación normativa · {activePrompt.normativeRef}
                          </p>
                          <p className="mt-1">{activePrompt.explanation}</p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="p-8 text-center text-sm text-[#4B5E53] dark:text-[#8FA598]">
                  Selecciona una cápsula de sensibilización en la columna izquierda para proyectarla
                  a tus aprendices.
                </div>
              )}

              {/* Connected Participants Roster */}
              <div className="pt-5 border-t border-[#EDF2EE] dark:border-[#1E2E24]">
                <h4 className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-3">
                  Participantes conectados en vivo ({roomState?.participants.length ?? 0})
                </h4>
                {!roomState || roomState.participants.length === 0 ? (
                  <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                    Sin aprendices conectados en este momento en la sala {activeRoomCode}.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                          <th className="py-2 pr-3 font-medium">Aprendiz</th>
                          <th className="py-2 px-3 font-medium">Doc.</th>
                          <th className="py-2 px-3 font-medium">Conexión</th>
                          <th className="py-2 pl-3 text-right font-medium">Participación</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                        {roomState.participants.map((p) => (
                          <tr key={p.id} className="h-9">
                            <td className="py-2 pr-3 font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                              {p.name}
                            </td>
                            <td className="py-2 px-3 font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              ***{p.documentLast4}
                            </td>
                            <td className="py-2 px-3">
                              <span
                                className={
                                  p.connected
                                    ? 'text-[#217300] dark:text-[#5CD629] font-medium'
                                    : 'text-[#6B7F74] dark:text-[#72877B]'
                                }
                              >
                                {p.connected ? 'En línea' : 'Desconectado'}
                              </span>
                            </td>
                            <td className="py-2 pl-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                              {p.responsesCount} resp. ({p.correctCount} aciertos)
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Consolidated Multi-Group Directory, Leaderboard & Analytics */}
          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 space-y-6 transition-colors duration-300">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#EDF2EE] dark:border-[#1E2E24] pb-4">
              <div>
                <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  Trazabilidad y Analítica de la Ficha {roomState?.fichaNumber ?? fichaNumber}
                </h3>
                <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
                  Historial persistente de ingresos, insignias gamificadas, tabla de posiciones y
                  comparativa entre grupos.
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Vistas analíticas del instructor"
                className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EEF3EF] dark:bg-[#16241C] rounded-lg"
              >
                {[
                  { id: 'directory', label: 'Registro de Aprendices' },
                  { id: 'leaderboard', label: 'Tabla de Posiciones' },
                  { id: 'analytics', label: 'Diagnóstico por Ejes' },
                  { id: 'cohorts', label: 'Comparativo Fichas' },
                ].map((tab) => {
                  const active = instructorSubTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() =>
                        setInstructorSubTab(
                          tab.id as 'directory' | 'leaderboard' | 'analytics' | 'cohorts'
                        )
                      }
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                          : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sub-tab 1: Apprentice Directory */}
            {instructorSubTab === 'directory' && (
              <div>
                {!roomState || roomState.registry.length === 0 ? (
                  <p className="text-sm text-[#4B5E53] dark:text-[#8FA598] py-4">
                    Aún no hay aprendices registrados en esta Ficha. Cuando ingresen con su nombre,
                    documento y Ficha quedarán listados aquí con su historial completo.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                          <th className="py-2 pr-4 font-medium">Aprendiz</th>
                          <th className="py-2 px-3 font-medium">Documento</th>
                          <th className="py-2 px-3 text-right font-medium">Ingresos</th>
                          <th className="py-2 px-3 text-right font-medium">Evaluaciones</th>
                          <th className="py-2 px-3 text-right font-medium">Mejor %</th>
                          <th className="py-2 px-3 text-right font-medium">Puntos</th>
                          <th className="py-2 px-3 text-right font-medium">Racha</th>
                          <th className="py-2 px-3 font-medium">Insignias</th>
                          <th className="py-2 pl-3 text-right font-medium">Último acceso</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                        {roomState.registry.map((reg) => (
                          <tr key={reg.id} className="h-10">
                            <td className="py-2 pr-4 font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                              {reg.fullName}
                            </td>
                            <td className="py-2 px-3 font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              {reg.documentNumber}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                              {reg.visitsCount}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                              {reg.evaluationsCount}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                              {reg.evaluationsCount > 0 ? `${reg.bestPercentage}%` : '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-[#217300] dark:text-[#5CD629] tabular-nums">
                              {reg.bestPoints > 0 ? `${reg.bestPoints} pts` : '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              {reg.maxStreak > 0 ? `${reg.maxStreak}x` : '—'}
                            </td>
                            <td className="py-2 px-3 text-[#42554B] dark:text-[#C3D3C9]">
                              {reg.badges.length > 0
                                ? reg.badges
                                    .map((b) => SENA_BADGES.find((sb) => sb.id === b)?.name ?? b)
                                    .join(', ')
                                : 'Sin insignias'}
                            </td>
                            <td className="py-2 pl-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              {new Date(reg.lastSeenAt).toLocaleString('es-CO', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab 2: Leaderboard */}
            {instructorSubTab === 'leaderboard' && (
              <div className="space-y-4">
                {sortedLeaderboard.length === 0 ? (
                  <p className="text-sm text-[#4B5E53] dark:text-[#8FA598] py-4">
                    Aún no se han enviado evaluaciones gamificadas en esta Ficha.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                          <th className="py-2 pr-3 font-medium">Puesto</th>
                          <th className="py-2 px-3 font-medium">Aprendiz</th>
                          <th className="py-2 px-3 font-medium">Documento</th>
                          <th className="py-2 px-3 text-right font-medium">Puntos</th>
                          <th className="py-2 px-3 text-right font-medium">Racha Máx.</th>
                          <th className="py-2 px-3 text-right font-medium">Insignias</th>
                          <th className="py-2 px-3 text-right font-medium">Acierto</th>
                          <th className="py-2 pl-3 font-medium">Eje a reforzar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                        {sortedLeaderboard.map((ev, idx) => (
                          <tr key={ev.id} className="h-10">
                            <td className="py-2 pr-3 font-mono font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                              <span className="inline-flex items-center gap-1.5">
                                {idx < 3 && (
                                  <Trophy
                                    className="w-3.5 h-3.5 text-[#217300] dark:text-[#5CD629]"
                                    aria-hidden="true"
                                  />
                                )}
                                #{idx + 1}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                              {ev.apprenticeName}
                            </td>
                            <td className="py-2 px-3 font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              {ev.documentNumber || '—'}
                            </td>
                            <td className="py-2 px-3 text-right font-mono font-semibold text-[#217300] dark:text-[#5CD629] tabular-nums">
                              {ev.points} pts
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                              {ev.maxStreak}x
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                              {ev.badges.length}
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                              {ev.percentage}% ({ev.score}/{ev.totalQuestions})
                            </td>
                            <td className="py-2 pl-3 text-[#42554B] dark:text-[#C3D3C9]">
                              {AXIS_LABELS[ev.weakestAxis] ?? ev.weakestAxis}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Sub-tab 3: 4-Axis Analytics */}
            {instructorSubTab === 'analytics' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {cohortAxisSummary.map((item) => (
                  <div
                    key={item.axis}
                    className="border border-[#E6ECE7] dark:border-[#223329] rounded-lg p-4 bg-[#FCFEFC] dark:bg-[#16241C] space-y-2"
                  >
                    <p className="text-xs font-medium text-[#4B5E53] dark:text-[#8FA598]">
                      {item.label}
                    </p>
                    <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                      {item.pct !== null ? `${item.pct}%` : '—'}
                    </p>
                    <div className="w-full h-1.5 bg-[#EEF3EF] dark:bg-[#0D1712] rounded-full overflow-hidden">
                      <div
                        className={`h-full ${
                          item.pct === null
                            ? 'bg-transparent'
                            : item.pct >= 75
                              ? 'bg-[#217300] dark:bg-[#49B81D]'
                              : 'bg-[#D97706] dark:bg-[#F59E0B]'
                        }`}
                        style={{ width: `${item.pct ?? 0}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                      {item.total > 0
                        ? `${item.correct}/${item.total} respuestas correctas`
                        : 'Sin evaluaciones aún'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Sub-tab 4: Multi-Ficha Comparison */}
            {instructorSubTab === 'cohorts' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                      <th className="py-2 pr-3 font-medium">Ficha / Sala</th>
                      <th className="py-2 px-3 font-medium">Programa</th>
                      <th className="py-2 px-3 text-right font-medium">Aprendices</th>
                      <th className="py-2 px-3 text-right font-medium">Evaluaciones</th>
                      <th className="py-2 px-3 text-right font-medium">Promedio %</th>
                      <th className="py-2 px-3 text-right font-medium">Promedio Pts</th>
                      <th className="py-2 px-3 font-medium">Eje a reforzar</th>
                      <th className="py-2 pl-3 text-right font-medium">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                    {roomsList.map((r) => (
                      <tr key={r.roomCode} className="h-10">
                        <td className="py-2 pr-3 font-mono font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                          {r.fichaNumber} · {r.roomCode}
                        </td>
                        <td className="py-2 px-3 text-[#42554B] dark:text-[#C3D3C9]">
                          {r.programName}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                          {r.registeredCount}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                          {r.evaluationsCount}
                        </td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0F1F17] dark:text-[#EEF5F0]">
                          {r.avgPercentage !== null ? `${r.avgPercentage}%` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right font-mono text-[#217300] dark:text-[#5CD629] tabular-nums">
                          {r.avgPoints !== null ? `${r.avgPoints} pts` : '—'}
                        </td>
                        <td className="py-2 px-3 text-[#42554B] dark:text-[#C3D3C9]">
                          {r.weakestAxis ? AXIS_LABELS[r.weakestAxis] : '—'}
                        </td>
                        <td className="py-2 pl-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => selectExistingRoom(r)}
                            className="text-xs font-medium text-[#217300] dark:text-[#5CD629] hover:underline cursor-pointer"
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleArchive(r.roomCode, !r.archived)}
                            className="inline-flex items-center gap-1 text-xs text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] cursor-pointer"
                          >
                            <Archive className="w-3 h-3" aria-hidden="true" />
                            {r.archived ? 'Reactivar' : 'Archivar'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* APPRENTICE LIVE VIEW */}
      {role === 'apprentice' && (
        <div className="max-w-3xl mx-auto space-y-6">
          {!profile && (
            <ApprenticeRegistrationBar
              profile={profile}
              defaultRoomCode={activeRoomCode}
              onRegistered={(p) => {
                onProfileRegistered(p);
                setActiveRoomCode(p.roomCode);
                setRoomCodeInput(p.roomCode);
                onRoomCodeChange?.(p.roomCode);
              }}
              onClearProfile={onClearProfile}
            />
          )}

          {profile && (
            <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-6 transition-colors duration-300">
              {!activePrompt ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-base font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                    Esperando actividad del instructor
                  </p>
                  <p className="text-sm text-[#4B5E53] dark:text-[#8FA598]">
                    Cuando el instructor proyecte un dilema o sondeo, aparecerá aquí
                    automáticamente.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleApprenticeSubmit} className="space-y-5">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598] mb-1">
                      <span className="font-medium text-[#217300] dark:text-[#5CD629]">
                        {activePrompt.axisLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activePrompt.normativeRef}</span>
                    </div>
                    <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                      {activePrompt.title}
                    </h3>
                    <p className="mt-2 text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                      {activePrompt.question}
                    </p>
                  </div>

                  {activePrompt.kind === 'reflection' ? (
                    <div className="space-y-3">
                      <textarea
                        value={reflectionInput}
                        onChange={(e) => setReflectionInput(e.target.value)}
                        rows={3}
                        maxLength={240}
                        placeholder="Escribe tu compromiso breve..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      />
                      <button
                        type="submit"
                        disabled={!reflectionInput.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        Enviar al muro en vivo
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {(activePrompt.options ?? []).map((opt) => {
                        const isPicked =
                          (selectedOptionId || myCurrentResponse?.optionId) === opt.id;
                        const revealedCorrect =
                          roomState?.revealAnswer && activePrompt.correctOptionId === opt.id;
                        const revealedWrong =
                          roomState?.revealAnswer &&
                          myCurrentResponse?.optionId === opt.id &&
                          activePrompt.correctOptionId !== opt.id;

                        let style =
                          'bg-white dark:bg-[#111C16] border-[#D4DFD7] dark:border-[#2A3F32] hover:border-[#217300] dark:hover:border-[#5CD629] text-[#0F1F17] dark:text-[#EEF5F0]';
                        if (revealedCorrect) {
                          style =
                            'bg-[#EDF7EE] dark:bg-[#102916] border-[#217300] dark:border-[#49B81D] text-[#0F1F17] dark:text-[#EEF5F0]';
                        } else if (revealedWrong) {
                          style =
                            'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#DC2626] dark:border-[#EF4444] text-[#0F1F17] dark:text-[#EEF5F0]';
                        } else if (isPicked) {
                          style =
                            'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D] text-[#0F1F17] dark:text-[#EEF5F0]';
                        }

                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSelectedOptionId(opt.id)}
                            className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${style}`}
                          >
                            <span className="font-mono text-xs font-semibold uppercase mt-0.5 text-[#4B5E53] dark:text-[#8FA598]">
                              {opt.id}.
                            </span>
                            <span>{opt.text}</span>
                          </button>
                        );
                      })}

                      <button
                        type="submit"
                        disabled={!selectedOptionId}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        <Send className="w-4 h-4" aria-hidden="true" />
                        {myCurrentResponse ? 'Actualizar respuesta' : 'Enviar respuesta'}
                      </button>
                    </div>
                  )}

                  {myCurrentResponse && (
                    <div
                      role="status"
                      className="rounded-lg p-3.5 bg-[#F8FAF8] dark:bg-[#16241C] border border-[#DDE5DF] dark:border-[#223329] text-xs text-[#0F1F17] dark:text-[#EEF5F0]"
                    >
                      Respuesta registrada en la sala.{' '}
                      {!roomState?.revealAnswer &&
                        activePrompt.kind !== 'reflection' &&
                        'Cuando el instructor revele la norma verás la retroalimentación.'}
                    </div>
                  )}

                  {roomState?.revealAnswer && activePrompt.explanation && (
                    <div
                      className={`rounded-lg p-4 border flex items-start gap-3 ${
                        myCurrentResponse?.optionId === activePrompt.correctOptionId
                          ? 'bg-[#EDF7EE] dark:bg-[#102916] border-[#B8D7BC] dark:border-[#235930] text-[#144312] dark:text-[#A7F3B5]'
                          : 'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#FECACA] dark:border-[#69262B] text-[#991B1B] dark:text-[#FCA5A5]'
                      }`}
                    >
                      {myCurrentResponse?.optionId === activePrompt.correctOptionId ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                      )}
                      <div className="text-sm leading-relaxed">
                        <p className="font-semibold">Norma SENA · {activePrompt.normativeRef}</p>
                        <p className="mt-1">{activePrompt.explanation}</p>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Flame,
  Lock,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { AXIS_LABELS, QUIZ_QUESTIONS, SENA_BADGES } from '../data/senaContent';
import {
  ApprenticeProfile,
  EvaluationSubmission,
  LiveRoomState,
  ThematicAxis,
} from '../types/sena';
import { ApprenticeRegistrationBar } from './ApprenticeRegistrationBar';
import { SenaLogo } from './SenaLogo';

interface EvaluationSectionProps {
  profile: ApprenticeProfile | null;
  defaultRoomCode: string;
  isInstructor?: boolean;
  instructorToken?: string | null;
  onProfileRegistered: (profile: ApprenticeProfile) => void;
  onClearProfile: () => void;
  onEvaluationSaved?: (submission: EvaluationSubmission) => void;
  onGoToLive: () => void;
}

export function EvaluationSection({
  profile,
  defaultRoomCode,
  isInstructor = false,
  instructorToken = null,
  onProfileRegistered,
  onClearProfile,
  onEvaluationSaved,
  onGoToLive,
}: EvaluationSectionProps) {
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [confirmedMap, setConfirmedMap] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] = useState<EvaluationSubmission | null>(null);
  const [leaderboard, setLeaderboard] = useState<EvaluationSubmission[]>([]);

  const currentQuestion = QUIZ_QUESTIONS[currentIndex];
  const selectedOption = answers[currentQuestion.id];
  const isConfirmed = Boolean(confirmedMap[currentQuestion.id]);
  const answeredCount = Object.keys(confirmedMap).length;

  const liveGamification = useMemo(() => {
    let points = 0;
    let currentStreak = 0;
    let maxStreak = 0;
    let lastDelta = 0;

    for (let i = 0; i < QUIZ_QUESTIONS.length; i++) {
      const q = QUIZ_QUESTIONS[i];
      if (!confirmedMap[q.id]) continue;
      if (answers[q.id] === q.correctOptionId) {
        currentStreak += 1;
        if (currentStreak > maxStreak) maxStreak = currentStreak;
        const delta = 100 + (currentStreak - 1) * 25;
        points += delta;
        if (i === currentIndex) lastDelta = delta;
      } else {
        currentStreak = 0;
        if (i === currentIndex) lastDelta = 0;
      }
    }

    return { points, currentStreak, maxStreak, lastDelta };
  }, [answers, confirmedMap, currentIndex]);

  useEffect(() => {
    if (!completedResult && !isInstructor) return;
    const code = profile?.roomCode || defaultRoomCode || 'SENA-2026';
    const headers: Record<string, string> = {};
    if (instructorToken) {
      headers.Authorization = `Bearer ${instructorToken}`;
    }
    fetch(`/api/rooms/${encodeURIComponent(code)}`, { headers })
      .then((res) => (res.ok ? res.json() : null))
      .then((room: LiveRoomState | null) => {
        if (!room?.evaluations) return;
        const sorted = [...room.evaluations].sort(
          (a, b) =>
            b.points - a.points ||
            b.percentage - a.percentage ||
            a.submittedAt - b.submittedAt
        );
        setLeaderboard(sorted);
      })
      .catch(() => {
        // silent fallback
      });
  }, [completedResult, isInstructor, instructorToken, profile?.roomCode, defaultRoomCode]);

  function handleConfirmQuestion() {
    if (!selectedOption) return;
    setConfirmedMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
  }

  async function handleFinishAndSubmit() {
    if (!profile) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: profile.roomCode || defaultRoomCode || 'SENA-2026',
          apprenticeName: profile.fullName,
          documentNumber: profile.documentNumber,
          fichaCode: profile.fichaCode,
          answers,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || 'No se pudo guardar la evaluación en el servidor.');
      }

      const saved = (await response.json()) as EvaluationSubmission;
      setCompletedResult(saved);
      onEvaluationSaved?.(saved);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Error de conexión al registrar la evaluación.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setAnswers({});
    setConfirmedMap({});
    setCurrentIndex(0);
    setCompletedResult(null);
    setLeaderboard([]);
    setSubmitError(null);
    setStarted(false);
  }

  return (
    <section aria-labelledby="evaluacion-heading" className="space-y-8">
      <div className="border-b border-[#DDE5DF] dark:border-[#223329] pb-8">
        <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] tracking-wide mb-2">
          Módulo 03 · Diagnóstico Gamificado y Posiciones por Ficha
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="evaluacion-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] text-balance"
            >
              Evaluación de conocimiento con rachas e insignias SENA
            </h2>
            <p className="mt-3 text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
              Acumula puntos por cada acierto consecutivo, desbloquea insignias institucionales y
              compara tu avance en la tabla de posiciones de tu Ficha.
            </p>
          </div>
          <div className="text-sm text-[#4B5E53] dark:text-[#8FA598] shrink-0 tabular-nums">
            <span>{QUIZ_QUESTIONS.length} retos</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{SENA_BADGES.length} insignias SENA</span>
          </div>
        </div>
      </div>

      {/* Apprentice Registration Gate (shown only if unauthenticated apprentice) */}
      {!isInstructor && !profile && (
        <ApprenticeRegistrationBar
          profile={profile}
          defaultRoomCode={defaultRoomCode}
          onRegistered={onProfileRegistered}
          onClearProfile={onClearProfile}
        />
      )}

      {!started && !completedResult && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-6 transition-colors duration-300">
            <div className="flex items-start gap-3.5">
              <SenaLogo className="w-9 h-9 shrink-0 mt-0.5" decorative />
              <div>
                <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  Reglas de puntuación e insignias
                </h3>
                <p className="text-sm text-[#4B5E53] dark:text-[#8FA598] mt-1">
                  Cada respuesta correcta suma 100 puntos base más +25 puntos adicionales por cada
                  acierto consecutivo en racha.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SENA_BADGES.map((badge) => (
                <div
                  key={badge.id}
                  className="p-3.5 rounded-lg border border-[#E6ECE7] dark:border-[#223329] bg-[#F8FAF8] dark:bg-[#16241C] space-y-1"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                    <Award
                      className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0"
                      aria-hidden="true"
                    />
                    <span>{badge.name}</span>
                  </div>
                  <p className="text-xs text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                    {badge.description}
                  </p>
                  <p className="text-[11px] font-mono text-[#4B5E53] dark:text-[#8FA598]">
                    Meta: {badge.criteria}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <button
                type="button"
                disabled={!profile && !isInstructor}
                onClick={() => setStarted(true)}
                className="px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isInstructor
                  ? 'Explorar cuestionario (vista previa instructor)'
                  : profile
                    ? 'Iniciar evaluación gamificada'
                    : 'Registra primero tu ingreso arriba para comenzar'}
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-4 transition-colors duration-300">
            <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              Ejes que se evalúan
            </h3>
            <dl className="divide-y divide-[#EDF2EE] dark:divide-[#1E2E24]">
              {(Object.keys(AXIS_LABELS) as ThematicAxis[]).map((axis, idx) => (
                <div key={axis} className="py-3 flex items-center justify-between gap-4">
                  <dt className="text-sm font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                    <span className="font-mono text-xs text-[#217300] dark:text-[#5CD629] mr-2 tabular-nums">
                      0{idx + 1}.
                    </span>
                    {AXIS_LABELS[axis]}
                  </dt>
                  <dd className="font-mono text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                    2 preguntas
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] leading-relaxed pt-2">
              Al finalizar, tu resultado, racha máxima e insignias quedarán guardados en el
              historial de tu Ficha.
            </p>
          </div>
        </div>
      )}

      {!started && !completedResult && isInstructor && (
        <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-4 transition-colors duration-300">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Trophy
                className="w-5 h-5 text-[#217300] dark:text-[#5CD629]"
                aria-hidden="true"
              />
              <h3 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                Tabla de Posiciones · Sala {defaultRoomCode}
              </h3>
            </div>
            <span className="font-mono text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
              {leaderboard.length} evaluaciones
            </span>
          </div>
          {leaderboard.length === 0 ? (
            <p className="text-sm text-[#4B5E53] dark:text-[#8FA598]">
              Aún no hay evaluaciones registradas en esta sala. Cuando los aprendices finalicen su
              reto aparecerán aquí ordenados por puntaje y racha.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                    <th className="py-2 pr-3 font-medium">Puesto</th>
                    <th className="py-2 px-3 font-medium">Aprendiz</th>
                    <th className="py-2 px-3 text-right font-medium">Puntos</th>
                    <th className="py-2 px-3 text-right font-medium">Racha</th>
                    <th className="py-2 px-3 text-right font-medium">Insignias</th>
                    <th className="py-2 pl-3 text-right font-medium">Acierto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                  {leaderboard.slice(0, 15).map((item, idx) => (
                    <tr key={item.id} className="h-10">
                      <td className="py-2 pr-3 font-mono font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-2 px-3 font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                        {item.apprenticeName}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-[#217300] dark:text-[#5CD629] tabular-nums">
                        {item.points} pts
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                        {item.maxStreak}x
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                        {item.badges.length}
                      </td>
                      <td className="py-2 pl-3 text-right font-mono text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                        {item.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {started && !completedResult && (profile || isInstructor) && (
        <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-6 transition-colors duration-300">
          {/* Gamification Live HUD */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EDF2EE] dark:border-[#1E2E24]">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598]">
                <span className="font-medium text-[#217300] dark:text-[#5CD629]">
                  {currentQuestion.axisLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentQuestion.normativeRef}</span>
              </div>
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-1 tabular-nums">
                {isInstructor ? (
                  <>
                    Modo vista previa:{' '}
                    <strong className="text-[#0F1F17] dark:text-[#EEF5F0]">
                      Instructor SENA
                    </strong>{' '}
                    · Ficha {defaultRoomCode}
                  </>
                ) : (
                  <>
                    Aprendiz:{' '}
                    <strong className="text-[#0F1F17] dark:text-[#EEF5F0]">
                      {profile?.fullName}
                    </strong>{' '}
                    · Ficha {profile?.fichaCode}
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
              <div className="px-3 py-1.5 rounded-lg bg-[#F8FAF8] dark:bg-[#16241C] border border-[#E6ECE7] dark:border-[#223329] text-[#0F1F17] dark:text-[#EEF5F0]">
                Puntaje: <strong>{liveGamification.points} pts</strong>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EDF5EE] dark:bg-[#152B1B] border border-[#B8D7BC] dark:border-[#2D5E38] text-[#155210] dark:text-[#86EFAC]">
                <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  Racha: <strong>{liveGamification.currentStreak}x</strong>
                </span>
              </div>
              <span className="text-[#4B5E53] dark:text-[#8FA598]">
                {currentIndex + 1} / {QUIZ_QUESTIONS.length}
              </span>
            </div>
          </div>

          {/* Progress Track */}
          <div className="w-full h-1.5 bg-[#EEF3EF] dark:bg-[#16241C] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#217300] dark:bg-[#49B81D] transition-all duration-200"
              style={{ width: `${((currentIndex + 1) / QUIZ_QUESTIONS.length) * 100}%` }}
            />
          </div>

          <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] leading-snug">
            {currentQuestion.prompt}
          </h3>

          <div className="space-y-3">
            {currentQuestion.options.map((opt) => {
              const isSelected = selectedOption === opt.id;
              const isCorrectOption = opt.id === currentQuestion.correctOptionId;

              let styleClass =
                'bg-white dark:bg-[#111C16] border-[#D4DFD7] dark:border-[#2A3F32] hover:border-[#217300] dark:hover:border-[#5CD629] text-[#0F1F17] dark:text-[#EEF5F0]';

              if (isConfirmed) {
                if (isCorrectOption) {
                  styleClass =
                    'bg-[#EDF7EE] dark:bg-[#102916] border-[#217300] dark:border-[#49B81D] text-[#0F1F17] dark:text-[#EEF5F0]';
                } else if (isSelected && !isCorrectOption) {
                  styleClass =
                    'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#DC2626] dark:border-[#EF4444] text-[#0F1F17] dark:text-[#EEF5F0]';
                } else {
                  styleClass =
                    'bg-[#F8FAF8] dark:bg-[#142019] border-[#E6ECE7] dark:border-[#1E2E24] text-[#6B7F74] dark:text-[#72877B]';
                }
              } else if (isSelected) {
                styleClass =
                  'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D] text-[#0F1F17] dark:text-[#EEF5F0]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isConfirmed}
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: opt.id,
                    }))
                  }
                  className={`w-full text-left px-4 py-3.5 rounded-lg border text-sm transition-colors flex items-start gap-3 ${
                    isConfirmed ? 'cursor-default' : 'cursor-pointer'
                  } ${styleClass}`}
                >
                  <span className="font-mono text-xs font-semibold uppercase mt-0.5 text-[#4B5E53] dark:text-[#8FA598]">
                    {opt.id}.
                  </span>
                  <span className="leading-relaxed">{opt.text}</span>
                </button>
              );
            })}
          </div>

          {isConfirmed && (
            <div
              role="status"
              className={`rounded-lg p-4 border flex items-start gap-3 ${
                selectedOption === currentQuestion.correctOptionId
                  ? 'bg-[#EDF7EE] dark:bg-[#102916] border-[#B8D7BC] dark:border-[#235930] text-[#144312] dark:text-[#A7F3B5]'
                  : 'bg-[#FEF2F2] dark:bg-[#2C1215] border-[#FECACA] dark:border-[#69262B] text-[#991B1B] dark:text-[#FCA5A5]'
              }`}
            >
              {selectedOption === currentQuestion.correctOptionId ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div className="text-sm leading-relaxed">
                <p className="font-semibold">
                  {selectedOption === currentQuestion.correctOptionId
                    ? `Respuesta correcta · +${liveGamification.lastDelta} pts${
                        liveGamification.currentStreak > 1
                          ? ` (incluye bono de racha ${liveGamification.currentStreak}x)`
                          : ''
                      }`
                    : 'Revisión normativa · La racha vuelve a 0x'}
                </p>
                <p className="mt-1">{currentQuestion.explanation}</p>
              </div>
            </div>
          )}

          {submitError && (
            <p role="alert" className="text-sm text-[#B91C1C] dark:text-[#FCA5A5]">
              {submitError}
            </p>
          )}

          <div className="pt-4 border-t border-[#EDF2EE] dark:border-[#1E2E24] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {currentIndex > 0 && (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => prev - 1)}
                  className="px-4 py-2 text-sm font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors cursor-pointer"
                >
                  Anterior
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {!isConfirmed ? (
                <button
                  type="button"
                  disabled={!selectedOption}
                  onClick={handleConfirmQuestion}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Confirmar respuesta
                </button>
              ) : currentIndex < QUIZ_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#0F1F17] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#1D3529] dark:hover:bg-[#2C9604] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Siguiente pregunta
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : isInstructor ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#0F1F17] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#1D3529] dark:hover:bg-[#2C9604] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Finalizar vista previa
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting || answeredCount < QUIZ_QUESTIONS.length}
                  onClick={handleFinishAndSubmit}
                  className="px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {submitting ? 'Calculando y guardando...' : 'Finalizar y registrar puntaje'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {completedResult && (
        <div className="space-y-8">
          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-8 transition-colors duration-300">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-6 border-b border-[#EDF2EE] dark:border-[#1E2E24]">
              <div className="flex items-start gap-4">
                <SenaLogo className="w-11 h-11 shrink-0 mt-0.5" decorative />
                <div>
                  <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] mb-1">
                    Evaluación gamificada registrada · Ficha {completedResult.fichaCode}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                    {completedResult.apprenticeName}
                  </h3>
                  <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] mt-1">
                    {completedResult.percentage >= 75
                      ? 'Nivel de apropiación satisfactorio para iniciar etapa lectiva.'
                      : 'Se recomienda reforzar los ejes señalados en la sensibilización en vivo.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#E6ECE7] dark:border-[#223329] rounded-xl px-4 py-3 text-center">
                  <p className="text-[11px] text-[#4B5E53] dark:text-[#8FA598]">Aprobación</p>
                  <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                    {completedResult.percentage}%
                  </p>
                </div>
                <div className="bg-[#EDF5EE] dark:bg-[#152B1B] border border-[#B8D7BC] dark:border-[#2D5E38] rounded-xl px-4 py-3 text-center">
                  <p className="text-[11px] text-[#155210] dark:text-[#86EFAC]">Puntos</p>
                  <p className="font-mono text-2xl font-semibold text-[#155210] dark:text-[#86EFAC] tabular-nums">
                    {completedResult.points}
                  </p>
                </div>
                <div className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#E6ECE7] dark:border-[#223329] rounded-xl px-4 py-3 text-center">
                  <p className="text-[11px] text-[#4B5E53] dark:text-[#8FA598]">Racha máx.</p>
                  <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                    {completedResult.maxStreak}x
                  </p>
                </div>
              </div>
            </div>

            {/* Badges Section */}
            <div>
              <h4 className="text-base font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-4">
                Insignias SENA ({completedResult.badges.length} / {SENA_BADGES.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {SENA_BADGES.map((badge) => {
                  const unlocked = completedResult.badges.includes(badge.id);
                  return (
                    <div
                      key={badge.id}
                      className={`rounded-lg border p-3.5 space-y-1.5 ${
                        unlocked
                          ? 'bg-[#EDF7EE] dark:bg-[#102916] border-[#217300] dark:border-[#49B81D]'
                          : 'bg-[#F8FAF8] dark:bg-[#142019] border-[#E6ECE7] dark:border-[#1E2E24] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {unlocked ? (
                          <Award
                            className="w-4 h-4 text-[#217300] dark:text-[#5CD629]"
                            aria-hidden="true"
                          />
                        ) : (
                          <Lock
                            className="w-4 h-4 text-[#6B7F74] dark:text-[#72877B]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-[11px] font-medium text-[#4B5E53] dark:text-[#8FA598]">
                          {unlocked ? 'Desbloqueada' : 'Por lograr'}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        {badge.name}
                      </p>
                      <p className="text-[11px] text-[#42554B] dark:text-[#C3D3C9]">
                        {badge.criteria}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Axis Breakdown */}
            <div>
              <h4 className="text-base font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-4">
                Desempeño por eje temático
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(Object.keys(completedResult.axisBreakdown) as ThematicAxis[]).map((axis) => {
                  const stats = completedResult.axisBreakdown[axis];
                  const pct = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0;
                  const isWeak = axis === completedResult.weakestAxis && pct < 100;
                  return (
                    <div
                      key={axis}
                      className="border border-[#E6ECE7] dark:border-[#223329] rounded-lg p-4 space-y-2.5 bg-[#FCFEFC] dark:bg-[#16241C]"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                          {AXIS_LABELS[axis]}
                        </span>
                        <span className="font-mono text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                          {stats.correct}/{stats.total} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[#EEF3EF] dark:bg-[#0D1712] rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            pct >= 75
                              ? 'bg-[#217300] dark:bg-[#49B81D]'
                              : 'bg-[#D97706] dark:bg-[#F59E0B]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                        {isWeak
                          ? 'Prioridad de refuerzo en la sesión de sensibilización.'
                          : pct === 100
                            ? 'Apropiación completa en este eje.'
                            : 'Apropiación parcial; repasar casos del Reglamento.'}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-[#EDF2EE] dark:border-[#1E2E24] flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Realizar nuevo intento
              </button>
              <button
                type="button"
                onClick={onGoToLive}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Ir a Sensibilización en Vivo
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Ficha Leaderboard */}
          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-4 transition-colors duration-300">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Trophy
                  className="w-5 h-5 text-[#217300] dark:text-[#5CD629]"
                  aria-hidden="true"
                />
                <h4 className="text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  Tabla de Posiciones · Ficha {completedResult.fichaCode}
                </h4>
              </div>
              <span className="font-mono text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                {leaderboard.length} intentos registrados
              </span>
            </div>

            {leaderboard.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E6ECE7] dark:border-[#223329] text-[#4B5E53] dark:text-[#8FA598]">
                      <th className="py-2 pr-3 font-medium">Puesto</th>
                      <th className="py-2 px-3 font-medium">Aprendiz</th>
                      <th className="py-2 px-3 text-right font-medium">Puntos</th>
                      <th className="py-2 px-3 text-right font-medium">Racha</th>
                      <th className="py-2 px-3 text-right font-medium">Insignias</th>
                      <th className="py-2 pl-3 text-right font-medium">Acierto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F2] dark:divide-[#1E2E24]">
                    {leaderboard.slice(0, 15).map((item, idx) => {
                      const isMine = item.id === completedResult.id;
                      return (
                        <tr
                          key={item.id}
                          className={`h-10 ${
                            isMine ? 'bg-[#EDF5EE]/70 dark:bg-[#152B1B]' : ''
                          }`}
                        >
                          <td className="py-2 pr-3 font-mono font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                            #{idx + 1}
                          </td>
                          <td className="py-2 px-3 font-medium text-[#0F1F17] dark:text-[#EEF5F0]">
                            {item.apprenticeName}
                            {isMine ? ' (Tú)' : ''}
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-[#217300] dark:text-[#5CD629] tabular-nums">
                            {item.points} pts
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                            {item.maxStreak}x
                          </td>
                          <td className="py-2 px-3 text-right font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                            {item.badges.length}
                          </td>
                          <td className="py-2 pl-3 text-right font-mono text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                            {item.percentage}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

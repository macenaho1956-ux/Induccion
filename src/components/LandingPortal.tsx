import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { CASE_SCENARIOS, QUIZ_QUESTIONS, REGLAMENTO_ARTICLES } from '../data/senaContent';
import {
  ApprenticeProfile,
  InstructorSession,
  RoomSummary,
  UserRole,
} from '../types/sena';
import { FloatingTutorialPlayer } from './FloatingTutorialPlayer';
import { ResilientImage } from './ResilientImage';
import { SenaLogo } from './SenaLogo';

const TUTORIAL_VIDEO_SRC = '/assets/aistudio/2026__10_49_b4fd455f.mp4';

interface LandingPortalProps {
  initialRole?: UserRole;
  initialRoomCode?: string;
  onApprenticeAuthenticated: (profile: ApprenticeProfile) => void;
  onInstructorAuthenticated: (session: InstructorSession) => void;
}

export function LandingPortal({
  initialRole = 'apprentice',
  initialRoomCode = 'SENA-2026',
  onApprenticeAuthenticated,
  onInstructorAuthenticated,
}: LandingPortalProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);

  // Apprentice registration state
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [selectedFichaOption, setSelectedFichaOption] = useState<string>(initialRoomCode || 'SENA-2026');
  const [customFichaInput, setCustomFichaInput] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [apprenticeLoading, setApprenticeLoading] = useState(false);
  const [apprenticeError, setApprenticeError] = useState<string | null>(null);

  // Instructor login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [instructorLoading, setInstructorLoading] = useState(false);
  const [instructorError, setInstructorError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/rooms')
      .then((res) => (res.ok ? res.json() : []))
      .then((list: RoomSummary[]) => {
        if (!active || !Array.isArray(list)) return;
        const activeRooms = list.filter((r) => !r.archived);
        setRooms(activeRooms);

        if (activeRooms.length > 0) {
          const matched = activeRooms.find(
            (r) =>
              r.roomCode.toUpperCase() === initialRoomCode.toUpperCase() ||
              r.fichaNumber === initialRoomCode
          );
          if (matched) {
            setSelectedFichaOption(matched.roomCode);
          } else if (initialRoomCode && initialRoomCode !== 'SENA-2026') {
            setSelectedFichaOption('__custom__');
            setCustomFichaInput(initialRoomCode);
          } else {
            setSelectedFichaOption(activeRooms[0].roomCode);
          }
        }
      })
      .catch(() => {
        // fallback to manual ficha entry
        setSelectedFichaOption('__custom__');
      });

    return () => {
      active = false;
    };
  }, [initialRoomCode]);

  async function handleApprenticeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApprenticeError(null);

    const targetFicha =
      selectedFichaOption === '__custom__' || rooms.length === 0
        ? customFichaInput.trim() || selectedFichaOption
        : selectedFichaOption;

    if (fullName.trim().length < 3) {
      setApprenticeError('Ingresa tu nombre completo (mínimo 3 caracteres).');
      return;
    }
    if (documentNumber.trim().length < 4) {
      setApprenticeError('Ingresa tu número de documento (mínimo 4 caracteres).');
      return;
    }
    if (!targetFicha || targetFicha === '__custom__' || targetFicha.trim().length < 3) {
      setApprenticeError('Selecciona o escribe el número de Ficha asignado por tu instructor.');
      return;
    }

    setApprenticeLoading(true);
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(targetFicha.trim())}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          documentNumber: documentNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApprenticeError(
          data.error || 'No se encontró la Ficha ingresada. Verifica el número con tu instructor.'
        );
        return;
      }
      onApprenticeAuthenticated(data.profile as ApprenticeProfile);
    } catch {
      setApprenticeError('Error de conexión al validar tu registro en la Ficha.');
    } finally {
      setApprenticeLoading(false);
    }
  }

  async function handleInstructorSubmit(e: React.FormEvent) {
    e.preventDefault();
    setInstructorError(null);

    if (!username.trim() || !password) {
      setInstructorError('Ingresa el usuario y la contraseña de instructor.');
      return;
    }

    setInstructorLoading(true);
    try {
      const res = await fetch('/api/instructor/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setInstructorError(data.error || 'Credenciales de instructor inválidas.');
        return;
      }
      onInstructorAuthenticated({
        token: data.token,
        username: data.username,
        instructorName: data.instructorName,
      });
    } catch {
      setInstructorError('Error de conexión al validar la sesión de instructor.');
    } finally {
      setInstructorLoading(false);
    }
  }

  const useCustomFicha = selectedFichaOption === '__custom__' || rooms.length === 0;

  return (
    <div className="space-y-0">
      {/* Hero Split + Role Entry Portal */}
      <section
        aria-labelledby="landing-heading"
        className="border-b border-[#DDE5DF] dark:border-[#223329] bg-white dark:bg-[#111C16] transition-colors duration-300"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Left Column: Proposition + Role Selector + Role Form */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2.5">
                  <SenaLogo className="w-6 h-6 shrink-0" decorative />
                  <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629]">
                    Servicio Nacional de Aprendizaje · Portal de Inducción
                  </p>
                </div>
                <h1
                  id="landing-heading"
                  className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] leading-[1.08] text-balance"
                >
                  Apropia la Identidad y el Reglamento del Aprendiz
                </h1>
                <p className="text-sm sm:text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed max-w-xl">
                  Elige tu perfil de ingreso para acceder a los módulos, evaluaciones y
                  sensibilización en tiempo real correspondientes a tu rol.
                </p>
                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsTutorialOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#1E6B00] dark:text-[#5CD629] bg-[#EDF5EE] dark:bg-[#152B1B] border border-[#C6DEC9] dark:border-[#2C4E37] rounded-lg hover:bg-[#E1EFE3] dark:hover:bg-[#1B3823] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                  >
                    <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Ver video manual tutorial</span>
                  </button>
                  <span className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                    Guía de uso antes de ingresar · Ventana flotante
                  </span>
                </div>
              </div>

              {/* Role Switcher */}
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  1. Selecciona tu rol de ingreso
                </p>
                <div
                  role="tablist"
                  aria-label="Seleccionar rol de ingreso"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedRole === 'apprentice'}
                    onClick={() => {
                      setSelectedRole('apprentice');
                      setInstructorError(null);
                    }}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      selectedRole === 'apprentice'
                        ? 'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D]'
                        : 'bg-[#F8FAF8] dark:bg-[#16241C] border-[#DDE5DF] dark:border-[#223329] hover:border-[#94B89B] dark:hover:border-[#345940]'
                    }`}
                  >
                    <GraduationCap
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        selectedRole === 'apprentice'
                          ? 'text-[#217300] dark:text-[#5CD629]'
                          : 'text-[#4B5E53] dark:text-[#8FA598]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        Soy Aprendiz
                      </p>
                      <p className="text-xs text-[#42554B] dark:text-[#C3D3C9] mt-0.5 leading-snug">
                        Identidad, reglamento, evaluación gamificada y sala en vivo.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedRole === 'instructor'}
                    onClick={() => {
                      setSelectedRole('instructor');
                      setApprenticeError(null);
                    }}
                    className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
                      selectedRole === 'instructor'
                        ? 'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D]'
                        : 'bg-[#F8FAF8] dark:bg-[#16241C] border-[#DDE5DF] dark:border-[#223329] hover:border-[#94B89B] dark:hover:border-[#345940]'
                    }`}
                  >
                    <ShieldCheck
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        selectedRole === 'instructor'
                          ? 'text-[#217300] dark:text-[#5CD629]'
                          : 'text-[#4B5E53] dark:text-[#8FA598]'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        Soy Instructor
                      </p>
                      <p className="text-xs text-[#42554B] dark:text-[#C3D3C9] mt-0.5 leading-snug">
                        Gestión de Fichas, reportes, video institucional y panel en vivo.
                      </p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Form 1: Apprentice Identification */}
              {selectedRole === 'apprentice' && (
                <form
                  onSubmit={handleApprenticeSubmit}
                  className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-5 sm:p-6 space-y-4 transition-colors duration-300"
                >
                  <div>
                    <h2 className="text-base font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                      2. Datos básicos de identificación del aprendiz
                    </h2>
                    <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
                      Tu ingreso quedará registrado en la Ficha para guardar puntajes e insignias.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="landing-apprentice-name"
                        className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
                      >
                        Nombre completo
                      </label>
                      <input
                        id="landing-apprentice-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ej. Laura Camila Gómez"
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="landing-apprentice-doc"
                        className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
                      >
                        Número de documento
                      </label>
                      <input
                        id="landing-apprentice-doc"
                        type="text"
                        required
                        value={documentNumber}
                        onChange={(e) => setDocumentNumber(e.target.value)}
                        placeholder="Ej. 1020456789"
                        className="w-full px-3.5 py-2.5 text-sm font-mono bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <label
                      htmlFor="landing-apprentice-ficha"
                      className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0]"
                    >
                      Número de Ficha o Sala
                    </label>
                    {rooms.length > 0 && (
                      <select
                        id="landing-apprentice-ficha"
                        value={selectedFichaOption}
                        onChange={(e) => setSelectedFichaOption(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      >
                        {rooms.map((r) => (
                          <option key={r.roomCode} value={r.roomCode}>
                            Ficha {r.fichaNumber} · {r.programName} ({r.roomCode})
                          </option>
                        ))}
                        <option value="__custom__">Ingresar otro número de Ficha...</option>
                      </select>
                    )}

                    {useCustomFicha && (
                      <input
                        id={rooms.length === 0 ? 'landing-apprentice-ficha' : undefined}
                        type="text"
                        value={customFichaInput}
                        onChange={(e) => setCustomFichaInput(e.target.value.toUpperCase())}
                        placeholder="Escribe el número de Ficha (ej. 2994510)"
                        className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      />
                    )}
                  </div>

                  {apprenticeError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                    >
                      {apprenticeError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={apprenticeLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                  >
                    {apprenticeLoading ? 'Validando ingreso...' : 'Ingresar como Aprendiz'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              )}

              {/* Form 2: Instructor Credentials */}
              {selectedRole === 'instructor' && (
                <form
                  onSubmit={handleInstructorSubmit}
                  className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-5 sm:p-6 space-y-4 transition-colors duration-300"
                >
                  <div className="flex items-start gap-2.5">
                    <KeyRound
                      className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-1"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-base font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                        2. Validación de acceso para Instructor
                      </h2>
                      <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
                        Ingresa tus credenciales institucionales para gestionar Fichas, dirigir la
                        sensibilización y exportar reportes.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label
                        htmlFor="landing-instructor-user"
                        className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
                      >
                        Usuario
                      </label>
                      <input
                        id="landing-instructor-user"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Usuario institucional"
                        className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="landing-instructor-pass"
                        className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
                      >
                        Contraseña
                      </label>
                      <div className="relative">
                        <input
                          id="landing-instructor-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Ingresa tu contraseña"
                          className="w-full pl-3.5 pr-10 py-2.5 text-sm bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {instructorError && (
                    <p
                      role="alert"
                      className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5]"
                    >
                      {instructorError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={instructorLoading}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[44px]"
                  >
                    {instructorLoading ? 'Verificando acceso...' : 'Ingresar como Instructor'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              )}
            </div>

            {/* Right Column: Visual Showcase */}
            <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-[#DDE5DF] dark:border-[#223329] bg-[#EEF3EF] dark:bg-[#16241C] min-h-[320px] flex flex-col">
              <ResilientImage
                src="/src/assets/images/hero_sena_campus_1795551740040.jpg"
                alt="Aprendices SENA colaborando en mesas de trabajo técnico en un centro de formación"
                className="w-full h-full lg:h-full object-cover flex-1"
                fallbackTitle="Centro de Formación Profesional Integral SENA"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-white">
                <p className="text-xs font-medium text-[#A7F3B5]">
                  {selectedRole === 'apprentice'
                    ? 'Ruta del Aprendiz · Inducción y Reglamento'
                    : 'Consola del Instructor · Control Multi-Ficha'}
                </p>
                <p className="text-base sm:text-lg font-semibold mt-1 text-balance">
                  {selectedRole === 'apprentice'
                    ? 'Explora símbolos institucionales, canta el himno oficial, practica casos reales y suma puntos.'
                    : 'Crea salas por Ficha, configura videos, dirige debates en vivo y descarga trazabilidad CSV.'}
                </p>
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setIsTutorialOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold bg-white/95 hover:bg-white text-[#0F1F17] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                  >
                    <PlayCircle className="w-4 h-4 text-[#1E6B00] shrink-0" aria-hidden="true" />
                    <span>Reproducir manual en ventana flotante</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Strip below Hero Split */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-[#EDF2EE] dark:border-[#1E2E24]">
            <div className="space-y-1">
              <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                Multi-Ficha
              </p>
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                Registro separado y respaldo por cada grupo
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                {REGLAMENTO_ARTICLES.length} núcleos
              </p>
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                Reglamento del Aprendiz con casos de taller y LMS
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                {CASE_SCENARIOS.length + QUIZ_QUESTIONS.length} retos
              </p>
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                Evaluación con rachas, insignias y posiciones
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] tabular-nums">
                En tiempo real
              </p>
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                Sensibilización sincrónica e himno institucional
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Permissions Comparison Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-4 transition-colors duration-300">
            <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629]">
              01 · Opciones de la Vista Aprendiz
            </p>
            <h2 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              Experiencia guiada de aprendizaje
            </h2>
            <ul className="space-y-2.5 text-sm text-[#42554B] dark:text-[#C3D3C9]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Explorador de Escudo, Bandera, Logosímbolo e Himno del SENA.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Consulta del Reglamento del Aprendiz y casos prácticos interactivos.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Evaluación gamificada con rachas, insignias SENA y tabla de su Ficha.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Participación en vivo en los dilemas proyectados por el instructor.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-4 transition-colors duration-300">
            <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629]">
              02 · Opciones del Panel Instructor
            </p>
            <h2 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              Control de grupos, analítica y moderación
            </h2>
            <ul className="space-y-2.5 text-sm text-[#42554B] dark:text-[#C3D3C9]">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Creación, archivado y cambio inmediato entre múltiples Fichas.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Configuración de enlaces de video o carga de archivos MP4 locales.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Lanzamiento de cápsulas de sensibilización en vivo y creación de preguntas.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>Registro completo de ingresos, diagnóstico por ejes y descarga CSV/JSON.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>
      <FloatingTutorialPlayer
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        videoSrc={TUTORIAL_VIDEO_SRC}
      />
    </div>
  );
}

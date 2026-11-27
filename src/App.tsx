import { useEffect, useRef, useState } from 'react';
import { LogOut, Menu, Moon, ShieldCheck, Sun, X } from 'lucide-react';
import { ApprenticeRegistrationBar } from './components/ApprenticeRegistrationBar';
import { EvaluationSection } from './components/EvaluationSection';
import { IdentitySection } from './components/IdentitySection';
import { LandingPortal } from './components/LandingPortal';
import { LiveSensitizationSection } from './components/LiveSensitizationSection';
import { ReglamentoSection } from './components/ReglamentoSection';
import { SenaLogo } from './components/SenaLogo';
import { ApprenticeProfile, InstructorSession, UserRole } from './types/sena';

type ActiveTab = 'identidad' | 'reglamento' | 'evaluacion' | 'envivo';

const PROFILE_STORAGE_KEY = 'sena_induccion_apprentice_profile';

function readInitialParams(): {
  tab: ActiveTab;
  hasExplicitTab: boolean;
  roomCode: string;
  role: UserRole;
} {
  if (typeof window === 'undefined') {
    return { tab: 'identidad', hasExplicitTab: false, roomCode: 'SENA-2026', role: 'apprentice' };
  }
  const params = new URLSearchParams(window.location.search);
  const modo = params.get('modo');
  const rol = params.get('rol');
  const sala = params.get('sala');

  const hasExplicitTab =
    modo === 'envivo' || modo === 'reglamento' || modo === 'evaluacion' || modo === 'identidad';

  return {
    tab: hasExplicitTab ? modo : 'identidad',
    hasExplicitTab,
    roomCode: sala ? sala.toUpperCase() : 'SENA-2026',
    role: rol === 'instructor' ? 'instructor' : 'apprentice',
  };
}

function getInitialDark(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

function loadSavedProfile(): ApprenticeProfile | null {
  try {
    const raw = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ApprenticeProfile;
    if (parsed?.fullName && parsed?.roomCode) return parsed;
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const initial = readInitialParams();
  const savedProfile = loadSavedProfile();

  const [sessionRole, setSessionRole] = useState<UserRole | null>(
    savedProfile ? 'apprentice' : null
  );
  const [apprenticeProfile, setApprenticeProfile] = useState<ApprenticeProfile | null>(
    savedProfile
  );
  const [instructorSession, setInstructorSession] = useState<InstructorSession | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>(initial.tab);
  const [roomCode, setRoomCode] = useState<string>(savedProfile?.roomCode || initial.roomCode);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(getInitialDark);
  const [isThemeBlurring, setIsThemeBlurring] = useState(false);
  const switchTimerRef = useRef<number | null>(null);
  const endTimerRef = useRef<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab, sessionRole]);

  useEffect(() => {
    return () => {
      if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
      if (endTimerRef.current) window.clearTimeout(endTimerRef.current);
    };
  }, []);

  function handleProfileRegistered(profile: ApprenticeProfile) {
    setApprenticeProfile(profile);
    setRoomCode(profile.roomCode);
    setSessionRole('apprentice');
    try {
      sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage errors
    }
  }

  function handleApprenticeAuthenticated(profile: ApprenticeProfile) {
    handleProfileRegistered(profile);
    setActiveTab(initial.hasExplicitTab ? initial.tab : 'identidad');
  }

  function handleInstructorAuthenticated(session: InstructorSession) {
    setApprenticeProfile(null);
    try {
      sessionStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
    setInstructorSession(session);
    setSessionRole('instructor');
    setActiveTab('envivo');
  }

  async function handleLogout() {
    if (sessionRole === 'instructor' && instructorSession?.token) {
      try {
        await fetch('/api/instructor/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${instructorSession.token}` },
        });
      } catch {
        // silent cleanup
      }
    }
    setInstructorSession(null);
    setApprenticeProfile(null);
    setSessionRole(null);
    setMobileMenuOpen(false);
    try {
      sessionStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  function handleToggleTheme() {
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    if (endTimerRef.current) window.clearTimeout(endTimerRef.current);

    const nextDark = !isDark;
    setIsThemeBlurring(false);

    window.requestAnimationFrame(() => {
      setIsThemeBlurring(true);
    });

    switchTimerRef.current = window.setTimeout(() => {
      setIsDark(nextDark);
      document.documentElement.classList.toggle('dark', nextDark);
      try {
        localStorage.setItem('sena-theme', nextDark ? 'dark' : 'light');
      } catch {
        // ignore storage errors
      }
    }, 140);

    endTimerRef.current = window.setTimeout(() => {
      setIsThemeBlurring(false);
    }, 450);
  }

  function navigateTo(tab: ActiveTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  const apprenticeNavItems: { id: ActiveTab; label: string }[] = [
    { id: 'identidad', label: 'Identidad' },
    { id: 'reglamento', label: 'Reglamento' },
    { id: 'evaluacion', label: 'Evaluación' },
    { id: 'envivo', label: 'En Vivo' },
  ];

  const instructorNavItems: { id: ActiveTab; label: string }[] = [
    { id: 'envivo', label: 'Panel Instructor' },
    { id: 'identidad', label: 'Identidad y Video' },
    { id: 'reglamento', label: 'Reglamento' },
    { id: 'evaluacion', label: 'Evaluación' },
  ];

  const activeNavItems =
    sessionRole === 'instructor' ? instructorNavItems : apprenticeNavItems;

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F8FAF8] text-[#0F1F17] dark:bg-[#0A120E] dark:text-[#EEF5F0] transition-colors duration-300 ${
        isThemeBlurring ? 'theme-blur-transition' : ''
      }`}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#F8FAF8]/95 dark:bg-[#0A120E]/95 backdrop-blur-xs border-b border-[#DDE5DF] dark:border-[#223329] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              if (sessionRole === 'instructor') navigateTo('envivo');
              else if (sessionRole === 'apprentice') navigateTo('identidad');
            }}
            className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SenaLogo className="w-7 h-7 shrink-0" decorative />
            <span>SENA Inducción</span>
          </button>

          {/* Zone 2: Role-Scoped Navigation */}
          {sessionRole ? (
            <nav
              aria-label="Navegación principal"
              className="hidden md:flex items-center gap-7 text-sm font-medium text-[#42554B] dark:text-[#B0C4B8]"
            >
              {activeNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#217300] dark:border-[#5CD629] text-[#0F1F17] dark:text-[#EEF5F0] font-semibold'
                        : 'border-transparent hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] hover:border-[#B8D7BC] dark:hover:border-[#345940]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          ) : (
            <div className="hidden md:flex items-center gap-6 text-xs text-[#4B5E53] dark:text-[#8FA598]">
              <span>Identidad Institucional</span>
              <span aria-hidden="true">·</span>
              <span>Reglamento del Aprendiz</span>
              <span aria-hidden="true">·</span>
              <span>Sensibilización en Vivo</span>
            </div>
          )}

          {/* Zone 3: Top-right Theme Toggle + Session Control */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-[#D4DFD7] dark:border-[#2A3F32] bg-white dark:bg-[#111C16] text-[#0F1F17] dark:text-[#EEF5F0] hover:bg-[#F1F5F2] dark:hover:bg-[#192820] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                  <span className="hidden sm:inline">Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#0F1F17]" aria-hidden="true" />
                  <span className="hidden sm:inline">Modo oscuro</span>
                </>
              )}
            </button>

            {sessionRole && (
              <>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-[#D4DFD7] dark:border-[#2A3F32] bg-white dark:bg-[#111C16] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F1F5F2] dark:hover:bg-[#192820] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Cambiar rol / Salir
                </button>

                <button
                  type="button"
                  aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
                  onClick={() => setMobileMenuOpen((v) => !v)}
                  className="md:hidden p-2 rounded-lg border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] bg-white dark:bg-[#111C16] min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  {mobileMenuOpen ? (
                    <X className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <Menu className="w-5 h-5" aria-hidden="true" />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Drawer */}
        {sessionRole && mobileMenuOpen && (
          <div className="md:hidden border-t border-[#DDE5DF] dark:border-[#223329] bg-white dark:bg-[#111C16] px-4 py-3 space-y-2">
            <div className="flex flex-wrap gap-2">
              {activeNavItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`px-3 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#EDF5EE] dark:bg-[#183320] text-[#155210] dark:text-[#86EFAC] font-semibold'
                        : 'text-[#42554B] dark:text-[#C3D3C9] bg-[#F8FAF8] dark:bg-[#16241C]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full py-2 text-xs font-semibold border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg"
            >
              Cambiar rol / Salir
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {!sessionRole ? (
          <LandingPortal
            initialRole={initial.role}
            initialRoomCode={initial.roomCode}
            onApprenticeAuthenticated={handleApprenticeAuthenticated}
            onInstructorAuthenticated={handleInstructorAuthenticated}
          />
        ) : (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
            {/* Active Session Bar */}
            {sessionRole === 'apprentice' && (
              <ApprenticeRegistrationBar
                profile={apprenticeProfile}
                defaultRoomCode={roomCode}
                onRegistered={handleProfileRegistered}
                onClearProfile={handleLogout}
                compact
              />
            )}

            {sessionRole === 'instructor' && instructorSession && (
              <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 transition-colors duration-300">
                <div className="flex items-center gap-3 text-sm">
                  <ShieldCheck
                    className="w-5 h-5 text-[#217300] dark:text-[#5CD629] shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <span className="font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                      {instructorSession.instructorName} ({instructorSession.username})
                    </span>
                    <span className="mx-2 text-[#4B5E53] dark:text-[#8FA598]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-mono text-xs font-medium text-[#217300] dark:text-[#5CD629] tabular-nums">
                      Sala activa: {roomCode}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                >
                  Cerrar sesión de instructor
                </button>
              </div>
            )}

            {/* Role-Scoped Module Viewports */}
            {activeTab === 'identidad' && (
              <IdentitySection
                activeRoomCode={roomCode}
                canEditMedia={sessionRole === 'instructor'}
                instructorToken={instructorSession?.token ?? null}
                onGoToEvaluation={() => navigateTo('evaluacion')}
              />
            )}

            {activeTab === 'reglamento' && <ReglamentoSection />}

            {activeTab === 'evaluacion' && (
              <EvaluationSection
                profile={apprenticeProfile}
                defaultRoomCode={roomCode}
                isInstructor={sessionRole === 'instructor'}
                instructorToken={instructorSession?.token ?? null}
                onProfileRegistered={handleProfileRegistered}
                onClearProfile={handleLogout}
                onGoToLive={() => navigateTo('envivo')}
              />
            )}

            {activeTab === 'envivo' && (
              <LiveSensitizationSection
                key={sessionRole}
                profile={apprenticeProfile}
                initialRoomCode={roomCode}
                lockedRole={sessionRole}
                instructorToken={instructorSession?.token ?? null}
                onRoomCodeChange={(newCode) => setRoomCode(newCode)}
                onProfileRegistered={handleProfileRegistered}
                onClearProfile={handleLogout}
              />
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-[#DDE5DF] dark:border-[#223329] bg-white dark:bg-[#111C16] transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#4B5E53] dark:text-[#8FA598]">
          <div className="flex items-center gap-3">
            <SenaLogo className="w-6 h-6 shrink-0" decorative />
            <p>
              SENA Inducción Viva · Prototipo pedagógico para apropiación del Reglamento del
              Aprendiz e Identidad Institucional
            </p>
          </div>
          {sessionRole && (
            <div className="flex items-center gap-4">
              {activeNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}

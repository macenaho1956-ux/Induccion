import { useEffect, useRef, useState } from 'react';
import {
  Maximize,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface FloatingTutorialPlayerProps {
  isOpen: boolean;
  onClose: () => void;
  videoSrc: string;
  title?: string;
  subtitle?: string;
}

const PLAYBACK_RATES = [1, 1.25, 1.5, 0.75] as const;

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function FloatingTutorialPlayer({
  isOpen,
  onClose,
  videoSrc,
  title = 'Manual tutorial de ingreso a la plataforma',
  subtitle = 'Guía rápida para aprendices antes de iniciar sesión',
}: FloatingTutorialPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerWrapperRef = useRef<HTMLDivElement | null>(null);

  const [isMini, setIsMini] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRateIndex, setPlaybackRateIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hasError, setHasError] = useState(false);

  const playbackRate = PLAYBACK_RATES[playbackRateIndex];

  useEffect(() => {
    if (!isOpen) {
      const vid = videoRef.current;
      if (vid && !vid.paused) {
        vid.pause();
      }
      setIsPlaying(false);
      setIsMini(false);
      return;
    }
    setHasError(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) return;
        onClose();
        return;
      }
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') {
        return;
      }
      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        seekBy(10);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.key.toLowerCase() === 'm') {
        e.preventDefault();
        toggleMute();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  useEffect(() => {
    function handleFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  if (!isOpen) return null;

  function togglePlayPause() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused || vid.ended) {
      vid.play().catch(() => {
        // user gesture or load pending
      });
    } else {
      vid.pause();
    }
  }

  function seekBy(deltaSeconds: number) {
    const vid = videoRef.current;
    if (!vid) return;
    const maxTime = Number.isFinite(vid.duration) ? vid.duration : duration;
    const next = Math.max(0, Math.min(maxTime || 0, vid.currentTime + deltaSeconds));
    vid.currentTime = next;
    setCurrentTime(next);
  }

  function handleScrub(e: React.ChangeEvent<HTMLInputElement>) {
    const next = Number(e.target.value);
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(next)) return;
    vid.currentTime = next;
    setCurrentTime(next);
  }

  function toggleMute() {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
  }

  function handleVolumeChange(e: React.ChangeEvent<HTMLInputElement>) {
    const nextVol = Number(e.target.value);
    const vid = videoRef.current;
    if (!vid) return;
    vid.volume = nextVol;
    vid.muted = nextVol === 0;
    setVolume(nextVol);
    setIsMuted(nextVol === 0);
  }

  function cyclePlaybackRate() {
    const nextIdx = (playbackRateIndex + 1) % PLAYBACK_RATES.length;
    setPlaybackRateIndex(nextIdx);
    const vid = videoRef.current;
    if (vid) {
      vid.playbackRate = PLAYBACK_RATES[nextIdx];
    }
  }

  async function toggleFullscreen() {
    const wrapper = playerWrapperRef.current;
    if (!wrapper) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await wrapper.requestFullscreen();
      }
    } catch {
      // fullscreen unsupported in sandboxed frame
    }
  }

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div
      className={
        isMini
          ? 'fixed bottom-4 right-4 z-50 w-[min(420px,calc(100vw-2rem))] pointer-events-auto'
          : 'fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-xs'
      }
      role="dialog"
      aria-modal={!isMini}
      aria-label={title}
      onClick={!isMini ? onClose : undefined}
    >
      <div
        ref={playerWrapperRef}
        onClick={(e) => e.stopPropagation()}
        className={`w-full rounded-xl border border-[#DDE5DF] dark:border-[#223329] bg-white dark:bg-[#111C16] shadow-2xl overflow-hidden flex flex-col transition-colors duration-200 ${
          isMini ? '' : 'max-w-3xl'
        }`}
      >
        {/* Floating Window Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#DDE5DF] dark:border-[#223329] bg-[#F8FAF8] dark:bg-[#16241C]">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0] truncate">
              {title}
            </h2>
            {!isMini && (
              <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] truncate">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsMini((v) => !v)}
              title={isMini ? 'Ampliar ventana del tutorial' : 'Minimizar a ventana flotante'}
              aria-label={isMini ? 'Ampliar ventana del tutorial' : 'Minimizar a ventana flotante'}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] text-xs font-medium text-[#42554B] dark:text-[#C3D3C9] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#217300]"
            >
              {isMini ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ampliar</span>
                </>
              ) : (
                <>
                  <PictureInPicture2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Mini flotante</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana del video tutorial"
              className="inline-flex items-center justify-center w-9 h-9 text-[#42554B] dark:text-[#C3D3C9] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#217300]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Video Viewport */}
        <div className="relative aspect-video w-full bg-[#0A120E] flex items-center justify-center group">
          {hasError ? (
            <div className="p-6 text-center space-y-2 max-w-sm">
              <p className="text-sm font-semibold text-[#EEF5F0]">
                No se pudo cargar el video tutorial
              </p>
              <p className="text-xs text-[#C3D3C9]">
                Verifica tu conexión e intenta abrir nuevamente el manual audiovisual.
              </p>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                src={videoSrc}
                playsInline
                preload="metadata"
                onClick={togglePlayPause}
                onLoadedMetadata={(e) => {
                  const vid = e.currentTarget;
                  setDuration(vid.duration || 0);
                  vid.playbackRate = playbackRate;
                }}
                onTimeUpdate={(e) => {
                  setCurrentTime(e.currentTarget.currentTime);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() => setHasError(true)}
                className="w-full h-full object-contain cursor-pointer"
              >
                Tu navegador no admite reproducción de video MP4.
              </video>

              {!isPlaying && (
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label="Reproducir video manual tutorial"
                  className="absolute inset-0 flex items-center justify-center bg-black/30 hover:bg-black/40 transition-colors cursor-pointer"
                >
                  <span className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#1E6B00] hover:bg-[#155210] text-white flex items-center justify-center shadow-lg transition-transform hover:scale-105">
                    <Play className="w-6 h-6 sm:w-7 sm:h-7 ml-0.5" aria-hidden="true" />
                  </span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Custom Video Player Controls */}
        <div className="px-4 py-3 bg-[#F8FAF8] dark:bg-[#16241C] border-t border-[#DDE5DF] dark:border-[#223329] space-y-2.5">
          {/* Progress / Seek Slider */}
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={duration > 0 ? currentTime : 0}
              onChange={handleScrub}
              disabled={hasError || duration === 0}
              aria-label="Progreso de reproducción del video"
              className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-[#217300] dark:accent-[#5CD629] bg-[#DDE5DF] dark:bg-[#223329]"
              style={{
                background: `linear-gradient(to right, #217300 ${progressPercent}%, rgba(148, 163, 154, 0.35) ${progressPercent}%)`,
              }}
            />
          </div>

          {/* Primary Controls Row */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={togglePlayPause}
                disabled={hasError}
                aria-label={isPlaying ? 'Pausar video' : 'Reproducir video'}
                className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg bg-[#1E6B00] dark:bg-[#247D00] text-white hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4 ml-0.5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => seekBy(-10)}
                disabled={hasError}
                title="Retroceder 10 segundos"
                aria-label="Retroceder 10 segundos"
                className="inline-flex items-center justify-center gap-1 px-2 min-h-[40px] text-xs font-mono font-medium text-[#0F1F17] dark:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors cursor-pointer tabular-nums"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>10s</span>
              </button>

              <button
                type="button"
                onClick={() => seekBy(10)}
                disabled={hasError}
                title="Adelantar 10 segundos"
                aria-label="Adelantar 10 segundos"
                className="inline-flex items-center justify-center gap-1 px-2 min-h-[40px] text-xs font-mono font-medium text-[#0F1F17] dark:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors cursor-pointer tabular-nums"
              >
                <span>10s</span>
                <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              <span className="ml-1 text-xs font-mono text-[#42554B] dark:text-[#C3D3C9] tabular-nums whitespace-nowrap">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {/* Volume */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  disabled={hasError}
                  aria-label={isMuted || volume === 0 ? 'Activar sonido' : 'Silenciar sonido'}
                  className="inline-flex items-center justify-center w-9 h-9 text-[#42554B] dark:text-[#C3D3C9] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors cursor-pointer"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
                {!isMini && (
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="Control de volumen"
                    className="hidden sm:block w-20 h-1.5 rounded-lg appearance-none cursor-pointer accent-[#217300] dark:accent-[#5CD629] bg-[#DDE5DF] dark:bg-[#223329]"
                  />
                )}
              </div>

              {/* Playback Speed */}
              <button
                type="button"
                onClick={cyclePlaybackRate}
                disabled={hasError}
                title="Cambiar velocidad de reproducción"
                aria-label={`Velocidad de reproducción ${playbackRate}x`}
                className="px-2.5 min-h-[36px] text-xs font-mono font-semibold text-[#0F1F17] dark:text-[#EEF5F0] border border-[#D4DFD7] dark:border-[#2A3F32] bg-white dark:bg-[#111C16] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              >
                {playbackRate}x
              </button>

              {/* Fullscreen */}
              <button
                type="button"
                onClick={toggleFullscreen}
                disabled={hasError}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className="inline-flex items-center justify-center w-9 h-9 text-[#42554B] dark:text-[#C3D3C9] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] hover:bg-[#EDF5EE] dark:hover:bg-[#1E3325] rounded-lg transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Maximize className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

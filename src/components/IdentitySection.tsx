import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Film, Link2, Settings2, Upload } from 'lucide-react';
import {
  HYMN_STANZAS,
  IDENTITY_SYMBOLS,
  LEARNING_STAGES,
  PRESENTATION_CHAPTERS,
  SENA_PRINCIPLES,
} from '../data/senaContent';
import { MediaResourceConfig } from '../types/sena';
import { ResilientImage } from './ResilientImage';
import { SenaLogo } from './SenaLogo';

interface IdentitySectionProps {
  activeRoomCode: string;
  canEditMedia?: boolean;
  instructorToken?: string | null;
  onGoToEvaluation: () => void;
}

function isDirectVideoFile(url: string): boolean {
  return url.startsWith('/api/media/') || /\.(mp4|webm)(\?.*)?$/i.test(url);
}

export function IdentitySection({
  activeRoomCode,
  canEditMedia = false,
  instructorToken = null,
  onGoToEvaluation,
}: IdentitySectionProps) {
  const [selectedSymbolId, setSelectedSymbolId] = useState<string>(IDENTITY_SYMBOLS[0].id);
  const [mediaTab, setMediaTab] = useState<'himno' | 'presentacion'>('himno');
  const [selectedStanzaIndex, setSelectedStanzaIndex] = useState<number>(1);
  const [selectedChapterIndex, setSelectedChapterIndex] = useState<number>(1);

  const [mediaConfig, setMediaConfig] = useState<{
    himno: MediaResourceConfig;
    presentacion: MediaResourceConfig;
  } | null>(null);
  const [showMediaEditor, setShowMediaEditor] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [titleInput, setTitleInput] = useState('');
  const [savingMedia, setSavingMedia] = useState(false);
  const [uploadingMp4, setUploadingMp4] = useState(false);
  const [mediaFeedback, setMediaFeedback] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    const code = activeRoomCode || 'SENA-2026';
    fetch(`/api/rooms/${encodeURIComponent(code)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((room) => {
        if (!active || !room?.media) return;
        setMediaConfig(room.media);
      })
      .catch(() => {
        // silent fallback
      });
    return () => {
      active = false;
    };
  }, [activeRoomCode]);

  const currentMedia = mediaConfig?.[mediaTab];

  useEffect(() => {
    if (currentMedia) {
      setUrlInput(currentMedia.sourceType === 'url' ? currentMedia.url : '');
      setTitleInput(currentMedia.title);
    }
  }, [mediaTab, currentMedia]);

  const activeSymbol =
    IDENTITY_SYMBOLS.find((item) => item.id === selectedSymbolId) ?? IDENTITY_SYMBOLS[0];
  const activeStanza =
    HYMN_STANZAS.find((item) => item.index === selectedStanzaIndex) ?? HYMN_STANZAS[0];
  const activeChapter =
    PRESENTATION_CHAPTERS.find((item) => item.index === selectedChapterIndex) ??
    PRESENTATION_CHAPTERS[0];

  function handleVideoTimeUpdate() {
    const vid = videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    if (mediaTab === 'himno') {
      const matched = HYMN_STANZAS.find((s) => t >= s.startSec && t < s.endSec);
      if (matched && matched.index !== selectedStanzaIndex) {
        setSelectedStanzaIndex(matched.index);
      }
    } else {
      const matched = PRESENTATION_CHAPTERS.find((c) => t >= c.startSec && t < c.endSec);
      if (matched && matched.index !== selectedChapterIndex) {
        setSelectedChapterIndex(matched.index);
      }
    }
  }

  function seekToSecond(sec: number) {
    const vid = videoRef.current;
    if (vid && Number.isFinite(sec)) {
      vid.currentTime = sec;
      vid.play().catch(() => {
        // user gesture fallback
      });
    }
  }

  async function handleSaveVideoUrl(e: React.FormEvent) {
    e.preventDefault();
    setSavingMedia(true);
    setMediaFeedback(null);
    try {
      const code = activeRoomCode || 'SENA-2026';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (instructorToken) {
        headers.Authorization = `Bearer ${instructorToken}`;
      }
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/media`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          slot: mediaTab,
          url: urlInput.trim(),
          title: titleInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMediaFeedback({ type: 'error', text: data.error || 'No se pudo guardar el enlace.' });
        return;
      }
      setMediaConfig((prev) =>
        prev ? { ...prev, [mediaTab]: data } : prev
      );
      setMediaFeedback({
        type: 'ok',
        text: data.url
          ? 'Enlace audiovisual guardado para esta Ficha.'
          : 'Enlace removido correctamente.',
      });
    } catch {
      setMediaFeedback({ type: 'error', text: 'Error de red al guardar el enlace.' });
    } finally {
      setSavingMedia(false);
    }
  }

  async function handleMp4Upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaFeedback(null);

    if (file.size > 50 * 1024 * 1024) {
      setMediaFeedback({ type: 'error', text: 'El archivo MP4 supera el límite de 50 MB.' });
      return;
    }

    setUploadingMp4(true);
    try {
      const code = activeRoomCode || 'SENA-2026';
      const buffer = await file.arrayBuffer();
      const headers: Record<string, string> = { 'Content-Type': 'video/mp4' };
      if (instructorToken) {
        headers.Authorization = `Bearer ${instructorToken}`;
      }
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/media/${mediaTab}/upload`, {
        method: 'POST',
        headers,
        body: buffer,
      });
      const data = await res.json();
      if (!res.ok) {
        setMediaFeedback({ type: 'error', text: data.error || 'No se pudo cargar el MP4.' });
        return;
      }
      setMediaConfig((prev) =>
        prev ? { ...prev, [mediaTab]: data } : prev
      );
      setMediaFeedback({
        type: 'ok',
        text: `Video MP4 cargado y guardado (${(file.size / (1024 * 1024)).toFixed(1)} MB).`,
      });
    } catch {
      setMediaFeedback({ type: 'error', text: 'Error al subir el archivo MP4.' });
    } finally {
      setUploadingMp4(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  const hasVideo = Boolean(currentMedia?.url);
  const directVideo = currentMedia?.url ? isDirectVideoFile(currentMedia.url) : false;

  return (
    <section aria-labelledby="identidad-heading" className="space-y-12">
      <div className="border-b border-[#DDE5DF] dark:border-[#223329] pb-8">
        <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] tracking-wide mb-2">
          Módulo 01 · Cultura e Historia Institucional
        </p>
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <h2
              id="identidad-heading"
              className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F1F17] dark:text-[#EEF5F0] text-balance"
            >
              Identidad SENA y sentido de pertenencia
            </h2>
            <p className="mt-3 text-base text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
              Desde 1957, el Servicio Nacional de Aprendizaje invierte en el desarrollo social y
              técnico de Colombia. Apropiar sus símbolos e historia fortalece el proyecto de vida de
              cada aprendiz.
            </p>
          </div>
          <div className="text-sm text-[#4B5E53] dark:text-[#8FA598] shrink-0">
            <span>Decreto 118 de 1957</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Formación Gratuita y Pertinente</span>
          </div>
        </div>
      </div>

      {/* Interactive Symbols Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-5 flex flex-col justify-between bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl overflow-hidden transition-colors duration-300">
          {activeSymbol.id === 'logosimbolo' ? (
            <div className="aspect-[4/3] w-full flex flex-col items-center justify-center bg-[#F8FAF8] dark:bg-[#0D1712] p-8 transition-colors duration-300">
              <SenaLogo className="w-44 h-44 sm:w-52 sm:h-52" />
            </div>
          ) : activeSymbol.id === 'escudo' ? (
            <div className="aspect-[4/3] w-full flex items-center justify-center overflow-hidden bg-[#F8FAF8] dark:bg-[#F3F6F4] p-6 transition-colors duration-300">
              <ResilientImage
                src="/src/assets/images/escudo_sena_oficial.png"
                alt="Escudo oficial del SENA: piñón industrial, ramas de café y caduceo de comercio"
                className="w-full h-full object-contain"
                fallbackTitle="Escudo Oficial SENA"
              />
            </div>
          ) : (
            <div className="aspect-[4/3] w-full overflow-hidden bg-[#EEF3EF] dark:bg-[#16241C]">
              <ResilientImage
                src="/src/assets/images/identidad_simbolos_visual_1795551740200.jpg"
                alt="Elementos representativos de la Bandera y símbolos institucionales del SENA"
                className="w-full h-full object-cover"
                fallbackTitle="Símbolos Institucionales SENA"
              />
            </div>
          )}
          <div className="p-6 border-t border-[#EDF2EE] dark:border-[#1E2E24]">
            <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mb-1">Lectura simbólica</p>
            <p className="text-sm font-medium text-[#0F1F17] dark:text-[#EEF5F0] leading-relaxed">
              {activeSymbol.pedagogicalKey}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 flex flex-col justify-between transition-colors duration-300">
          <div>
            <div
              role="tablist"
              aria-label="Símbolos institucionales del SENA"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F2] dark:bg-[#16241C] rounded-lg mb-6"
            >
              {IDENTITY_SYMBOLS.map((symbol) => {
                const isActive = symbol.id === activeSymbol.id;
                return (
                  <button
                    key={symbol.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedSymbolId(symbol.id)}
                    className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                        : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                    }`}
                  >
                    {symbol.name}
                  </button>
                );
              })}
            </div>

            <h3 className="text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              {activeSymbol.name}
            </h3>
            <p className="text-sm text-[#217300] dark:text-[#5CD629] font-medium mt-1">
              {activeSymbol.subtitle}
            </p>
            <p className="mt-4 text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
              {activeSymbol.meaning}
            </p>

            <dl className="mt-6 divide-y divide-[#EDF2EE] dark:divide-[#1E2E24] border-t border-[#EDF2EE] dark:border-[#1E2E24]">
              {activeSymbol.elements.map((el) => (
                <div key={el.label} className="py-3.5 flex flex-col sm:flex-row sm:gap-6">
                  <dt className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0] sm:w-44 shrink-0">
                    {el.label}
                  </dt>
                  <dd className="text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                    {el.detail}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-6 pt-5 border-t border-[#EDF2EE] dark:border-[#1E2E24] flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
              Explora los 3 símbolos antes de presentar la evaluación diagnóstica
            </span>
            <button
              type="button"
              onClick={onGoToEvaluation}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#217300] dark:text-[#5CD629] hover:text-[#155210] dark:hover:text-[#86EFAC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Validar conocimiento en evaluación
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Institutional Audiovisual Center: Himno SENA + Presentación Institucional */}
      <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-6 transition-colors duration-300">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-[#EDF2EE] dark:border-[#1E2E24]">
          <div>
            <p className="text-xs font-medium text-[#217300] dark:text-[#5CD629] mb-1">
              Centro Audiovisual · Sala {activeRoomCode || 'SENA-2026'}
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              Himno del SENA y Presentación Institucional
            </h3>
            <p className="text-sm text-[#4B5E53] dark:text-[#8FA598] mt-1">
              Reproduce el video oficial con letra o capítulos sincronizados, o configura un enlace
              / archivo MP4 para tu grupo.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Seleccionar recurso audiovisual"
              className="inline-flex items-center gap-1 p-1 bg-[#F1F5F2] dark:bg-[#16241C] rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === 'himno'}
                onClick={() => setMediaTab('himno')}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mediaTab === 'himno'
                    ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                    : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                }`}
              >
                Himno del SENA
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mediaTab === 'presentacion'}
                onClick={() => setMediaTab('presentacion')}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mediaTab === 'presentacion'
                    ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                    : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                }`}
              >
                Presentación Institucional
              </button>
            </div>

            {canEditMedia && (
              <button
                type="button"
                onClick={() => setShowMediaEditor((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg hover:bg-[#F3F6F4] dark:hover:bg-[#192820] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
                {showMediaEditor ? 'Cerrar configuración' : 'Configurar video'}
              </button>
            )}
          </div>
        </div>

        {/* Instructor Media Configuration Panel */}
        {canEditMedia && showMediaEditor && (
          <div className="bg-[#F8FAF8] dark:bg-[#16241C] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-5 space-y-5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleSaveVideoUrl} className="lg:col-span-7 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  <Link2 className="w-4 h-4 text-[#217300] dark:text-[#5CD629]" aria-hidden="true" />
                  <span>
                    Enlace editable para{' '}
                    {mediaTab === 'himno' ? 'Himno del SENA' : 'Presentación Institucional'}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={titleInput}
                    onChange={(e) => setTitleInput(e.target.value)}
                    placeholder="Título del recurso"
                    className="px-3 py-2 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0]"
                  />
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... o .mp4"
                    className="sm:col-span-2 px-3 py-2 text-xs bg-white dark:bg-[#111C16] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0]"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={savingMedia}
                    className="px-4 py-2 text-xs font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 cursor-pointer"
                  >
                    {savingMedia ? 'Guardando...' : 'Guardar enlace'}
                  </button>
                  <span className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                    Admite YouTube, Vimeo o enlace directo .mp4 con https://
                  </span>
                </div>
              </form>

              <div className="lg:col-span-5 lg:border-l lg:border-[#DDE5DF] dark:lg:border-[#223329] lg:pl-6 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  <Upload className="w-4 h-4 text-[#217300] dark:text-[#5CD629]" aria-hidden="true" />
                  <span>O subir archivo MP4 local</span>
                </div>
                <p className="text-xs text-[#4B5E53] dark:text-[#8FA598]">
                  Ideal para ambientes sin conexión externa. Permite buscar estrofas por tiempo
                  directamente sobre el reproductor.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/mp4"
                  onChange={handleMp4Upload}
                  disabled={uploadingMp4}
                  className="block w-full text-xs text-[#42554B] dark:text-[#C3D3C9] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-[#D4DFD7] dark:file:border-[#2A3F32] file:text-xs file:font-medium file:bg-white dark:file:bg-[#111C16] file:text-[#0F1F17] dark:file:text-[#EEF5F0] cursor-pointer"
                />
                {uploadingMp4 && (
                  <p className="text-xs text-[#217300] dark:text-[#5CD629]">
                    Subiendo archivo MP4 al servidor...
                  </p>
                )}
              </div>
            </div>

            {mediaFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  mediaFeedback.type === 'ok'
                    ? 'text-[#217300] dark:text-[#5CD629]'
                    : 'text-[#991B1B] dark:text-[#FCA5A5]'
                }`}
              >
                {mediaFeedback.text}
              </p>
            )}
          </div>
        )}

        {/* Video Stage + Synchronized Lyrics / Chapters */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Video Player */}
          <div className="lg:col-span-7 space-y-3">
            <div className="aspect-video w-full rounded-xl overflow-hidden border border-[#DDE5DF] dark:border-[#223329] bg-[#0D1712] flex items-center justify-center">
              {hasVideo ? (
                directVideo ? (
                  <video
                    ref={videoRef}
                    key={currentMedia?.url}
                    src={currentMedia?.url}
                    controls
                    onTimeUpdate={handleVideoTimeUpdate}
                    className="w-full h-full object-contain bg-black"
                  >
                    Tu navegador no admite reproducción de video MP4.
                  </video>
                ) : (
                  <iframe
                    key={currentMedia?.url}
                    src={currentMedia?.url}
                    title={currentMedia?.title || 'Video Institucional SENA'}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                )
              ) : (
                <div className="p-8 text-center space-y-3 max-w-md">
                  <Film
                    className="w-10 h-10 text-[#5CD629] mx-auto opacity-85"
                    aria-hidden="true"
                  />
                  <p className="text-base font-semibold text-[#EEF5F0]">
                    {mediaTab === 'himno'
                      ? 'Video del Himno del SENA por configurar'
                      : 'Video de Presentación Institucional por configurar'}
                  </p>
                  <p className="text-xs text-[#C3D3C9] leading-relaxed">
                    {canEditMedia
                      ? 'Pulsa “Configurar video” para pegar el enlace oficial de YouTube/Vimeo o subir un archivo MP4 institucional para esta Ficha.'
                      : 'El instructor aún no ha cargado el video de este recurso para la Ficha. Mientras tanto puedes explorar la letra y capítulos sincronizados a la derecha.'}
                  </p>
                  {canEditMedia && (
                    <button
                      type="button"
                      onClick={() => setShowMediaEditor(true)}
                      className="px-4 py-2 text-xs font-semibold bg-[#247D00] text-white rounded-lg hover:bg-[#2C9604] transition-colors cursor-pointer"
                    >
                      Configurar enlace o subir MP4
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5E53] dark:text-[#8FA598]">
              <span>
                {currentMedia?.title ||
                  (mediaTab === 'himno'
                    ? 'Himno del SENA · Letra: Luis Alfredo Sarmiento · Música: Daniel Marles'
                    : 'Presentación Institucional SENA')}
              </span>
              {directVideo && (
                <span>Sincronización automática por tiempo activada</span>
              )}
            </div>
          </div>

          {/* Right: Synchronized Lyrics or Presentation Chapters */}
          <div className="lg:col-span-5 space-y-4">
            {mediaTab === 'himno' ? (
              <>
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F2] dark:bg-[#16241C] rounded-lg">
                  {HYMN_STANZAS.map((stanza) => {
                    const active = stanza.index === activeStanza.index;
                    return (
                      <button
                        key={stanza.index}
                        type="button"
                        onClick={() => {
                          setSelectedStanzaIndex(stanza.index);
                          if (directVideo) seekToSecond(stanza.startSec);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#213328] text-[#0F1F17] dark:text-[#EEF5F0] shadow-xs'
                            : 'text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0]'
                        }`}
                      >
                        {stanza.title}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-[#F8FAF8] dark:bg-[#16241C] rounded-lg p-5 border border-[#E6ECE7] dark:border-[#223329] space-y-3">
                  <div className="flex items-center justify-between text-xs text-[#217300] dark:text-[#5CD629] font-medium">
                    <span>{activeStanza.title}</span>
                    <span className="font-mono tabular-nums">
                      0:{String(activeStanza.startSec).padStart(2, '0')} –{' '}
                      {Math.floor(activeStanza.endSec / 60)}:
                      {String(activeStanza.endSec % 60).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="space-y-1 text-base font-medium text-[#0F1F17] dark:text-[#EEF5F0] leading-relaxed">
                    {activeStanza.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>
                </div>

                <div className="pt-1">
                  <h4 className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-1">
                    Sentido formativo para el aprendiz
                  </h4>
                  <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                    {activeStanza.meaning}
                  </p>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  Capítulos de la Presentación Institucional
                </p>
                <div className="space-y-2.5">
                  {PRESENTATION_CHAPTERS.map((chap) => {
                    const active = chap.index === activeChapter.index;
                    return (
                      <button
                        key={chap.index}
                        type="button"
                        onClick={() => {
                          setSelectedChapterIndex(chap.index);
                          if (directVideo) seekToSecond(chap.startSec);
                        }}
                        className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EDF5EE] dark:bg-[#152B1B] border-[#217300] dark:border-[#49B81D]'
                            : 'bg-[#F8FAF8] dark:bg-[#16241C] border-[#E6ECE7] dark:border-[#223329]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs mb-1">
                          <span className="font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                            {chap.title}
                          </span>
                          <span className="font-mono text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
                            {Math.floor(chap.startSec / 60)}:
                            {String(chap.startSec % 60).padStart(2, '0')}
                          </span>
                        </div>
                        <p className="text-xs text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                          {chap.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Principles & Stages */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 transition-colors duration-300">
          <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0] mb-6">
            Principios de la Formación Profesional Integral
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {SENA_PRINCIPLES.map((item) => (
              <div
                key={item.code}
                className="space-y-2 pb-4 border-b border-[#EDF2EE] dark:border-[#1E2E24] sm:border-b-0"
              >
                <span className="font-mono text-xs font-semibold text-[#217300] dark:text-[#5CD629] tabular-nums">
                  {item.code}.
                </span>
                <h4 className="text-base font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  {item.title}
                </h4>
                <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl p-6 sm:p-8 space-y-6 transition-colors duration-300">
          <h3 className="text-xl font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
            Ruta de Etapas Formativas
          </h3>
          <div className="space-y-6 divide-y divide-[#EDF2EE] dark:divide-[#1E2E24]">
            {LEARNING_STAGES.map((stage, idx) => (
              <div key={stage.stage} className={idx > 0 ? 'pt-6' : ''}>
                <p className="text-sm font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
                  {stage.stage}
                </p>
                <p className="text-xs text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
                  {stage.duration}
                </p>
                <p className="text-sm text-[#42554B] dark:text-[#C3D3C9] mt-2 leading-relaxed">
                  {stage.focus}
                </p>
                <ul className="mt-3 space-y-2">
                  {stage.milestones.map((m) => (
                    <li
                      key={m}
                      className="flex items-start gap-2 text-xs text-[#42554B] dark:text-[#C3D3C9] leading-relaxed"
                    >
                      <CheckCircle2
                        className="w-4 h-4 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

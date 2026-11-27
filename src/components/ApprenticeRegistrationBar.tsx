import { useEffect, useState } from 'react';
import { CheckCircle2, UserCheck } from 'lucide-react';
import { ApprenticeProfile, RoomSummary } from '../types/sena';

interface ApprenticeRegistrationBarProps {
  profile: ApprenticeProfile | null;
  defaultRoomCode: string;
  onRegistered: (profile: ApprenticeProfile) => void;
  onClearProfile: () => void;
  compact?: boolean;
}

export function ApprenticeRegistrationBar({
  profile,
  defaultRoomCode,
  onRegistered,
  onClearProfile,
  compact = false,
}: ApprenticeRegistrationBarProps) {
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [selectedRoomCode, setSelectedRoomCode] = useState(defaultRoomCode || 'SENA-2026');
  const [fullName, setFullName] = useState('');
  const [documentNumber, setDocumentNumber] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    setSelectedRoomCode(defaultRoomCode || 'SENA-2026');
  }, [defaultRoomCode]);

  useEffect(() => {
    let active = true;
    fetch('/api/rooms')
      .then((res) => (res.ok ? res.json() : []))
      .then((list: RoomSummary[]) => {
        if (!active || !Array.isArray(list)) return;
        const activeRooms = list.filter((r) => !r.archived);
        setRooms(activeRooms);
      })
      .catch(() => {
        // silent fallback to typed room code
      });
    return () => {
      active = false;
    };
  }, [profile]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 3 || documentNumber.trim().length < 4) {
      setError('Ingresa tu nombre completo y número de documento (mínimo 4 dígitos).');
      return;
    }

    setSubmitting(true);
    try {
      const code = selectedRoomCode.trim() || 'SENA-2026';
      const res = await fetch(`/api/rooms/${encodeURIComponent(code)}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          documentNumber: documentNumber.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'No se pudo registrar tu ingreso en la Ficha.');
        return;
      }
      onRegistered(data.profile as ApprenticeProfile);
      setIsEditing(false);
      setFullName('');
      setDocumentNumber('');
    } catch {
      setError('Error de conexión al registrar tu ingreso.');
    } finally {
      setSubmitting(false);
    }
  }

  if (profile && !isEditing) {
    return (
      <div className="bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 transition-colors duration-300">
        <div className="flex items-center gap-3">
          <CheckCircle2
            className="w-5 h-5 text-[#217300] dark:text-[#5CD629] shrink-0"
            aria-hidden="true"
          />
          <div className="text-sm">
            <span className="font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
              {profile.fullName}
            </span>
            <span className="mx-2 text-[#4B5E53] dark:text-[#8FA598]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs text-[#4B5E53] dark:text-[#8FA598] tabular-nums">
              Doc. {profile.documentNumber}
            </span>
            <span className="mx-2 text-[#4B5E53] dark:text-[#8FA598]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-xs font-medium text-[#217300] dark:text-[#5CD629] tabular-nums">
              Ficha {profile.fichaCode} ({profile.roomCode})
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setFullName(profile.fullName);
              setDocumentNumber(profile.documentNumber);
              setSelectedRoomCode(profile.roomCode);
              setIsEditing(true);
            }}
            className="text-xs font-medium text-[#4B5E53] dark:text-[#8FA598] hover:text-[#0F1F17] dark:hover:text-[#EEF5F0] underline cursor-pointer"
          >
            Cambiar aprendiz o Ficha
          </button>
          <button
            type="button"
            onClick={onClearProfile}
            className="text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] hover:underline cursor-pointer"
          >
            Salir
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`bg-white dark:bg-[#111C16] border border-[#DDE5DF] dark:border-[#223329] rounded-xl transition-colors duration-300 ${
        compact ? 'p-5 space-y-4' : 'p-6 sm:p-8 space-y-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <UserCheck
          className="w-5 h-5 text-[#217300] dark:text-[#5CD629] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div>
          <h3 className="text-base sm:text-lg font-semibold text-[#0F1F17] dark:text-[#EEF5F0]">
            Registro guiado de ingreso del aprendiz
          </h3>
          <p className="text-xs sm:text-sm text-[#4B5E53] dark:text-[#8FA598] mt-0.5">
            Registra tu nombre, documento y número de Ficha para guardar tu historial, insignias y
            evaluación en el grupo correspondiente.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
        <div>
          <label
            htmlFor="reg-fullname"
            className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
          >
            Nombre completo
          </label>
          <input
            id="reg-fullname"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ej. Laura Camila Gómez"
            className="w-full px-3 py-2 text-sm bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-doc"
            className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
          >
            Número de documento
          </label>
          <input
            id="reg-doc"
            type="text"
            value={documentNumber}
            onChange={(e) => setDocumentNumber(e.target.value)}
            placeholder="Ej. 1020456789"
            className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] placeholder:text-[#6B7F74] dark:placeholder:text-[#72877B] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-ficha"
            className="block text-xs font-medium text-[#0F1F17] dark:text-[#EEF5F0] mb-1.5"
          >
            Ficha o Sala activa
          </label>
          {rooms.length > 0 ? (
            <select
              id="reg-ficha"
              value={selectedRoomCode}
              onChange={(e) => setSelectedRoomCode(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0] focus:outline-none focus:border-[#217300] dark:focus:border-[#5CD629]"
            >
              {rooms.map((r) => (
                <option key={r.roomCode} value={r.roomCode}>
                  Ficha {r.fichaNumber} · {r.roomCode}
                </option>
              ))}
            </select>
          ) : (
            <input
              id="reg-ficha"
              type="text"
              value={selectedRoomCode}
              onChange={(e) => setSelectedRoomCode(e.target.value.toUpperCase())}
              placeholder="SENA-2026"
              className="w-full px-3 py-2 text-sm font-mono uppercase bg-white dark:bg-[#16241C] border border-[#D4DFD7] dark:border-[#2A3F32] rounded-lg text-[#0F1F17] dark:text-[#EEF5F0]"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="w-full px-4 py-2 text-sm font-semibold bg-[#1E6B00] dark:bg-[#247D00] text-white rounded-lg hover:bg-[#155210] dark:hover:bg-[#2C9604] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {submitting ? 'Registrando...' : 'Registrar ingreso'}
          </button>
          {isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="px-3 py-2 text-xs font-medium border border-[#D4DFD7] dark:border-[#2A3F32] text-[#0F1F17] dark:text-[#EEF5F0] rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">
          {error}
        </p>
      )}
    </form>
  );
}

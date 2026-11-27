export type ThematicAxis =
  | 'identidad'
  | 'derechos_deberes'
  | 'prohibiciones_faltas'
  | 'etapa_productiva';

export type ReglamentoCategory =
  | 'Derechos'
  | 'Deberes'
  | 'Prohibiciones'
  | 'Faltas y Sanciones'
  | 'Proceso Disciplinario';

export type BadgeId =
  | 'identidad_tricolor'
  | 'guardian_reglamento'
  | 'rumbo_productivo'
  | 'racha_imparable'
  | 'excelencia_sena';

export interface SenaBadge {
  id: BadgeId;
  name: string;
  description: string;
  criteria: string;
}

export interface IdentitySymbol {
  id: string;
  name: string;
  subtitle: string;
  meaning: string;
  pedagogicalKey: string;
  elements: { label: string; detail: string }[];
}

export interface HymnStanza {
  index: number;
  title: string;
  startSec: number;
  endSec: number;
  lines: string[];
  meaning: string;
}

export interface PresentationChapter {
  index: number;
  title: string;
  startSec: number;
  endSec: number;
  summary: string;
  keyIdea: string;
}

export interface MediaResourceConfig {
  slot: 'himno' | 'presentacion';
  title: string;
  sourceType: 'url' | 'mp4' | 'none';
  url: string;
  updatedAt: number;
}

export interface ReglamentoArticle {
  id: string;
  code: string;
  category: ReglamentoCategory;
  title: string;
  summary: string;
  centerExample: string;
  keyPoints: string[];
}

export interface CaseScenario {
  id: string;
  axis: ThematicAxis;
  title: string;
  context: string;
  dilemma: string;
  options: {
    id: string;
    label: string;
    isCorrect: boolean;
    feedback: string;
  }[];
  normativeRef: string;
}

export interface QuizQuestion {
  id: string;
  axis: ThematicAxis;
  axisLabel: string;
  prompt: string;
  options: {
    id: string;
    text: string;
  }[];
  correctOptionId: string;
  explanation: string;
  normativeRef: string;
}

export interface LivePromptTemplate {
  id: string;
  kind: 'poll' | 'dilemma' | 'reflection';
  axis: ThematicAxis;
  axisLabel: string;
  title: string;
  question: string;
  normativeRef: string;
  options?: { id: string; text: string }[];
  correctOptionId?: string;
  explanation?: string;
}

export type UserRole = 'apprentice' | 'instructor';

export interface InstructorSession {
  token: string;
  username: string;
  instructorName: string;
}

export interface ApprenticeProfile {
  id: string;
  fullName: string;
  documentNumber: string;
  fichaCode: string;
  roomCode: string;
}

export interface ApprenticeRegistryEntry {
  id: string;
  fullName: string;
  documentNumber: string;
  fichaCode: string;
  firstSeenAt: number;
  lastSeenAt: number;
  visitsCount: number;
  evaluationsCount: number;
  bestPercentage: number;
  bestPoints: number;
  maxStreak: number;
  badges: BadgeId[];
}

export interface LiveParticipant {
  id: string;
  name: string;
  documentLast4: string;
  connected: boolean;
  joinedAt: number;
  responsesCount: number;
  correctCount: number;
}

export interface LiveResponse {
  id: string;
  promptId: string;
  participantId: string;
  participantName: string;
  optionId?: string;
  reflectionText?: string;
  isCorrect?: boolean;
  submittedAt: number;
}

export interface EvaluationSubmission {
  id: string;
  apprenticeId: string;
  apprenticeName: string;
  documentNumber: string;
  fichaCode: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  points: number;
  maxStreak: number;
  badges: BadgeId[];
  axisBreakdown: Record<ThematicAxis, { correct: number; total: number }>;
  weakestAxis: ThematicAxis;
  submittedAt: number;
}

export interface RoomSummary {
  roomCode: string;
  fichaNumber: string;
  programName: string;
  instructorName: string;
  archived: boolean;
  registeredCount: number;
  evaluationsCount: number;
  avgPercentage: number | null;
  avgPoints: number | null;
  weakestAxis: ThematicAxis | null;
  connectedCount: number;
  createdAt: number;
}

export interface LiveRoomState {
  roomCode: string;
  fichaNumber: string;
  programName: string;
  instructorName: string;
  archived: boolean;
  activePromptId: string | null;
  activePrompt: LivePromptTemplate | null;
  revealAnswer: boolean;
  createdAt: number;
  media: {
    himno: MediaResourceConfig;
    presentacion: MediaResourceConfig;
  };
  registry: ApprenticeRegistryEntry[];
  participants: LiveParticipant[];
  responses: LiveResponse[];
  evaluations: EvaluationSubmission[];
}

export type ServerToClientEvent =
  | { type: 'room:state'; payload: LiveRoomState }
  | { type: 'room:error'; payload: { message: string } }
  | { type: 'evaluation:recorded'; payload: EvaluationSubmission };

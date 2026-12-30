import type { Timestamp } from 'firebase/firestore';

export type ReportCategory = 'loose_non_threatening' | 'chasing_barking' | 'blocking_cornering' | 'attempted_bite' | 'bite_injury' | 'other';
export type RiskLevel = 'informational' | 'attention' | 'high' | 'critical';
export type ReportStatus = 'active' | 'resolved' | 'expired' | 'hidden';
export type VoteAction = 'still_there' | 'not_seen';
export type UpdateAction = VoteAction | 'status_changed';
export type ModerationReason = 'contains_pii' | 'false_report' | 'duplicate' | 'breed_bias' | 'harassment' | 'wrong_location' | 'resolved_outdated' | 'other';
export type ModerationStatus = 'open' | 'reviewed' | 'dismissed';
export type RecencyFilter = 'all' | '1h' | '6h' | '24h' | '7d';
export type ListScope = 'active' | 'resolved' | 'archived';

export const FIELD_LIMITS = {
  behaviorSummaryMin: 10, behaviorSummaryMax: 280, zoneLabelMin: 3, zoneLabelMax: 80,
  updateNoteMax: 160, resolutionNoteMax: 200, moderationDetailsMax: 400,
  moderationResolutionMax: 240, locationPrecisionM: 100,
} as const;

export const URUGUAY_BOUNDS = { latMin: -35.5, latMax: -30.0, lngMin: -58.6, lngMax: -53.0 } as const;
export const TREINTA_Y_TRES_CENTER: [number, number] = [-33.232, -54.384];
export const DEFAULT_MAP_ZOOM = 14;

export interface DogReport {
  id: string; category: ReportCategory; riskLevel: RiskLevel; behaviorSummary: string;
  zoneLabel: string; lat: number; lng: number; locationPrecisionM: number;
  animalPresent: boolean; injuryOccurred: boolean; status: ReportStatus;
  stillThereCount: number; notSeenCount: number; createdAt: Timestamp;
  updatedAt: Timestamp; lastConfirmedAt: Timestamp; expiresAt: Timestamp;
  resolutionNote?: string; moderatedAt?: Timestamp;
}
export interface ReportUpdate {
  id: string; reportId: string; action: UpdateAction; note?: string; createdAt: Timestamp;
}
export interface ModerationRequest {
  id: string; reportId: string; reason: ModerationReason; details?: string;
  status: ModerationStatus; resolutionNote?: string; createdAt: Timestamp; updatedAt?: Timestamp;
}
export interface ReportDraft {
  category: ReportCategory; riskLevel: RiskLevel; behaviorSummary: string; zoneLabel: string;
  lat: number; lng: number; animalPresent: boolean; injuryOccurred: boolean; expirationHours: number;
}
export const CATEGORY_OPTIONS: Array<{ value: ReportCategory; label: string; helper: string; suggestedRisk: RiskLevel }> = [
  { value: 'loose_non_threatening', label: 'Suelto sin conducta amenazante', helper: 'Circula suelto por la vereda o calle sin perseguir ni ladrar a personas.', suggestedRisk: 'informational' },
  { value: 'chasing_barking', label: 'Persigue o avanza ladrando', helper: 'Sigue a peatones, ciclistas o motos ladrando o cerrando el paso.', suggestedRisk: 'attention' },
  { value: 'blocking_cornering', label: 'Bloquea o acorrala personas', helper: 'Impide circular en una esquina, acceso o vereda.', suggestedRisk: 'high' },
  { value: 'attempted_bite', label: 'Intento de mordida o ataque', helper: 'Se abalanzó o intentó morder sin llegar a lesionar.', suggestedRisk: 'high' },
  { value: 'bite_injury', label: 'Mordedura o lesión', helper: 'Hubo mordedura o lesión física. Ante urgencia llamá al 911.', suggestedRisk: 'critical' },
  { value: 'other', label: 'Otra conducta observada', helper: 'Describí brevemente lo observado sin mencionar raza ni dueño.', suggestedRisk: 'informational' },
];
export const CATEGORY_LABELS: Record<ReportCategory, string> = CATEGORY_OPTIONS.reduce((acc, item) => ({ ...acc, [item.value]: item.label }), {} as Record<ReportCategory, string>);
export const RISK_META: Record<RiskLevel, { label: string; shortLabel: string; color: string; softBg: string; borderColor: string; textColor: string; description: string; rank: number }> = {
  informational: { label: 'Informativo', shortLabel: 'Info', color: '#2563EB', softBg: '#EFF6FF', borderColor: '#BFDBFE', textColor: '#1E40AF', description: 'Presencia sin conducta de riesgo inmediata.', rank: 1 },
  attention: { label: 'Atención', shortLabel: 'Atención', color: '#B45309', softBg: '#FFFBEB', borderColor: '#FDE68A', textColor: '#92400E', description: 'Se recomienda precaución al pasar caminando o en bicicleta.', rank: 2 },
  high: { label: 'Alto', shortLabel: 'Alto', color: '#C2410C', softBg: '#FFF7ED', borderColor: '#FED7AA', textColor: '#9A3412', description: 'Conducta agresiva o intento de ataque observado.', rank: 3 },
  critical: { label: 'Crítico', shortLabel: 'Crítico', color: '#B91C1C', softBg: '#FEF2F2', borderColor: '#FECACA', textColor: '#991B1B', description: 'Incidente con mordedura o lesión registrada.', rank: 4 },
};
export const STATUS_LABELS: Record<ReportStatus, string> = { active: 'Activa', resolved: 'Resuelta', expired: 'Vencida', hidden: 'Oculta (moderación)' };
export const EXPIRATION_PRESETS: Array<{ hours: number; label: string }> = [
  { hours: 2, label: '2 horas' }, { hours: 6, label: '6 horas' }, { hours: 12, label: '12 horas' },
  { hours: 24, label: '24 horas' }, { hours: 48, label: '48 horas' }, { hours: 168, label: '7 días' },
];
export const MODERATION_REASONS: Array<{ value: ModerationReason; label: string }> = [
  { value: 'contains_pii', label: 'Contiene datos personales o dirección exacta' },
  { value: 'breed_bias', label: 'Se basa en raza o apariencia y no en conducta' },
  { value: 'false_report', label: 'Posible reporte falso' }, { value: 'duplicate', label: 'Reporte duplicado' },
  { value: 'wrong_location', label: 'Ubicación incorrecta' }, { value: 'resolved_outdated', label: 'Situación ya resuelta o desactualizada' },
  { value: 'harassment', label: 'Acoso o señalamiento a personas' }, { value: 'other', label: 'Otro motivo' },
];
export const MODERATION_REASON_LABELS: Record<ModerationReason, string> = MODERATION_REASONS.reduce((acc, item) => ({ ...acc, [item.value]: item.label }), {} as Record<ModerationReason, string>);
export const RECENCY_OPTIONS: Array<{ value: RecencyFilter; label: string; ms: number | null }> = [
  { value: 'all', label: 'Todas', ms: null }, { value: '1h', label: '1 h', ms: 3600000 },
  { value: '6h', label: '6 h', ms: 21600000 }, { value: '24h', label: '24 h', ms: 86400000 },
  { value: '7d', label: '7 días', ms: 604800000 },
];

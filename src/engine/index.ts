/** Framework-independent TypeScript entry point for the same engine shipped to the Worker and PWA. */
import Guide from '../../public/launch-guide.js';

export type CandleState = 'unlit' | 'ember' | 'lit';
export type Workspace = 'services' | 'menu' | 'money' | 'milestone';
export type Evidence = 'paid' | 'quote' | 'listed' | 'needed' | 'owned' | 'skipped';
export interface EngineInput {
  answers: Record<string, unknown>;
  progress: Record<string, unknown>;
  knowledge: Record<string, unknown>;
  asOf: string;
  sim?: Record<string, unknown>;
}
export interface EvidenceLine {
  id: string;
  label: string;
  evidence: Evidence;
  amount: number | null;
  source: string;
  checkedOn: string;
}
export interface CostSection {
  total: number;
  unknown: number;
  groups: { label: string; total: number; lines: EvidenceLine[] }[];
}
export interface WorkspaceGuide {
  candles: { id: Workspace; n: string; label: string; state: CandleState }[];
  desk: { weekOf: string; weekEnd: string; openCount: number };
  money: { verified: { setup: CostSection; monthly: CostSection } };
  blueprint: { ready: boolean; rev: string };
}
export function readPractice(input: EngineInput): WorkspaceGuide {
  return Guide.build(input);
}

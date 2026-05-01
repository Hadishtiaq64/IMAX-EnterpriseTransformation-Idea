import type { ToolScores } from '../types';

export const WEIGHTS: Record<keyof ToolScores, number> = {
  accuracy: 0.25,
  easeOfIntegration: 0.15,
  dataPrivacy: 0.20,
  costEffectiveness: 0.15,
  businessValue: 0.25,
};

export function computeWeightedScore(scores: ToolScores): number {
  const keys = Object.keys(WEIGHTS) as (keyof ToolScores)[];
  let total = 0;
  for (const key of keys) {
    total += scores[key] * WEIGHTS[key];
  }
  return Math.round(total * 100) / 100;
}

export function getScoreColor(score: number): string {
  if (score >= 4) return '#10b981';
  if (score >= 3) return '#3b82f6';
  if (score >= 2) return '#f59e0b';
  return '#f43f5e';
}

export function getWeightedScoreColor(weighted: number): string {
  if (weighted >= 4) return '#10b981';
  if (weighted >= 3) return '#3b82f6';
  if (weighted >= 2) return '#f59e0b';
  return '#f43f5e';
}

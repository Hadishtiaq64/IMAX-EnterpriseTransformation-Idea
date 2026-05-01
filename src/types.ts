export type Category =
  | 'text-generation'
  | 'image-analysis'
  | 'data-processing'
  | 'code-generation'
  | 'other';

export type CostTier = 'free' | 'freemium' | 'paid';

export interface ToolScores {
  accuracy: number;
  easeOfIntegration: number;
  dataPrivacy: number;
  costEffectiveness: number;
  businessValue: number;
}

export interface ScoreHistoryEntry {
  timestamp: string;
  scores: ToolScores;
  weightedTotal: number;
}

export interface AITool {
  id: string;
  name: string;
  category: Category;
  costTier: CostTier;
  url: string;
  description: string;
  scores: ToolScores | null;
  scoreHistory: ScoreHistoryEntry[];
  createdAt: string;
}

export const CRITERIA_LABELS: Record<keyof ToolScores, string> = {
  accuracy: 'Accuracy',
  easeOfIntegration: 'Ease of Integration',
  dataPrivacy: 'Data Privacy Compliance',
  costEffectiveness: 'Cost Effectiveness',
  businessValue: 'Business Value',
};

export const CRITERIA_DESCRIPTIONS: Record<keyof ToolScores, string> = {
  accuracy: 'How accurate and reliable are the tool\'s outputs?',
  easeOfIntegration: 'How easy is it to integrate into existing systems?',
  dataPrivacy: 'How well does it comply with data privacy regulations?',
  costEffectiveness: 'How cost-effective is it relative to alternatives?',
  businessValue: 'What is the potential business impact and ROI?',
};

export const CATEGORY_LABELS: Record<Category, string> = {
  'text-generation': 'Text Generation',
  'image-analysis': 'Image Analysis',
  'data-processing': 'Data Processing',
  'code-generation': 'Code Generation',
  'other': 'Other',
};

export const COST_TIER_LABELS: Record<CostTier, string> = {
  free: 'Free',
  freemium: 'Freemium',
  paid: 'Paid',
};

export type TabId = 'livetest' | 'compare' | 'report';

export interface ModelTestResult {
  modelId: string;
  response: string;
  responseTimeMs: number;
  wordCount: number;
  error?: string;
}

export interface PendingTest {
  id: string;
  prompt: string;
  timestamp: string;
  results: ModelTestResult[];
}

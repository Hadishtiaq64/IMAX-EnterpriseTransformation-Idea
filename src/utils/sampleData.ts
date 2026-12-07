import type { AITool } from '../types';

export const sampleTools: AITool[] = [
  {
    id: 'sample-claude',
    name: 'Claude Sonnet 4.6',
    category: 'text-generation',
    costTier: 'paid',
    url: 'https://anthropic.com',
    description:
      'Anthropic\'s balanced model offering strong safety guardrails, nuanced reasoning, and excellent long-context handling for enterprise document workflows.',
    scores: {
      accuracy: 5,
      easeOfIntegration: 4,
      dataPrivacy: 5,
      costEffectiveness: 4,
      businessValue: 5,
    },
    scoreHistory: [
      {
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        scores: { accuracy: 5, easeOfIntegration: 4, dataPrivacy: 5, costEffectiveness: 4, businessValue: 5 },
        weightedTotal: 4.70,
      },
    ],
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'sample-nemotron',
    name: 'Nvidia Nemotron 30B',
    category: 'text-generation',
    costTier: 'free',
    url: 'https://build.nvidia.com/',
    description:
      'Nvidia\'s high-performance reasoning model. Exceptional for complex logic and analytical tasks at incredibly low latency.',
    scores: {
      accuracy: 4,
      easeOfIntegration: 5,
      dataPrivacy: 4,
      costEffectiveness: 5,
      businessValue: 4,
    },
    scoreHistory: [
      {
        timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
        scores: { accuracy: 4, easeOfIntegration: 5, dataPrivacy: 4, costEffectiveness: 5, businessValue: 4 },
        weightedTotal: 4.30,
      },
    ],
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'sample-groq',
    name: 'Groq (GPT OSS 120B)',
    category: 'text-generation',
    costTier: 'free',
    url: 'https://groq.com',
    description:
      'Ultra-low latency inference engine running OpenAI\'s open-weight GPT OSS 120B model. Ideal for applications requiring instantaneous text generation.',
    scores: {
      accuracy: 4,
      easeOfIntegration: 5,
      dataPrivacy: 3,
      costEffectiveness: 5,
      businessValue: 4,
    },
    scoreHistory: [
      {
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        scores: { accuracy: 4, easeOfIntegration: 5, dataPrivacy: 3, costEffectiveness: 5, businessValue: 4 },
        weightedTotal: 4.10,
      },
    ],
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'sample-deepseek',
    name: 'DeepSeek V3',
    category: 'text-generation',
    costTier: 'freemium',
    url: 'https://deepseek.com',
    description:
      'Highly capable open-weight model with strong coding and reasoning abilities at a fraction of the cost of proprietary counterparts.',
    scores: {
      accuracy: 5,
      easeOfIntegration: 3,
      dataPrivacy: 3,
      costEffectiveness: 5,
      businessValue: 4,
    },
    scoreHistory: [
      {
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        scores: { accuracy: 5, easeOfIntegration: 3, dataPrivacy: 3, costEffectiveness: 5, businessValue: 4 },
        weightedTotal: 4.05,
      },
    ],
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

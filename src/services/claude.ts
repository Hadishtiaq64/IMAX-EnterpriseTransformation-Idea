import type { AITool, ToolScores } from '../types';
import { CRITERIA_LABELS, CATEGORY_LABELS, COST_TIER_LABELS } from '../types';
import { WEIGHTS, computeWeightedScore } from '../utils/weights';

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

function buildToolSummary(tool: AITool): string {
  const scores = tool.scores!;
  const weighted = computeWeightedScore(scores);
  const scoreLines = (Object.keys(scores) as (keyof ToolScores)[])
    .map(
      (k) =>
        `  - ${CRITERIA_LABELS[k]}: ${scores[k]}/5 (weight: ${(WEIGHTS[k] * 100).toFixed(0)}%)`
    )
    .join('\n');

  return `### ${tool.name}
- Category: ${CATEGORY_LABELS[tool.category]}
- Cost Tier: ${COST_TIER_LABELS[tool.costTier]}
- Description: ${tool.description}
- Scores:
${scoreLines}
- Weighted Total: ${weighted.toFixed(2)}/5`;
}

export async function evaluateResponses(
  originalPrompt: string,
  responses: { modelId: string; text: string }[]
): Promise<Record<string, { accuracy: number; businessValue: number }>> {
  if (!API_KEY || API_KEY === 'your_anthropic_api_key_here' || API_KEY.trim() === '') {
    // Mock scores if API key is missing
    const mock: Record<string, { accuracy: number; businessValue: number }> = {};
    responses.forEach(r => {
      mock[r.modelId] = { accuracy: 4, businessValue: 4 };
    });
    return mock;
  }

  const systemPrompt = `You are an expert AI evaluator. You are given an original prompt and a set of responses from different AI models.
Your task is to evaluate each response strictly on two criteria on a scale of 1 to 5:
1. "accuracy": How relevant, coherent, and complete the response is relative to the original prompt.
2. "businessValue": How actionable, professional, and enterprise-relevant the response is.

Output ONLY valid JSON in the exact following format:
{
  "scores": {
    "modelId1": { "accuracy": 4, "businessValue": 5 },
    "modelId2": { "accuracy": 3, "businessValue": 3 }
  }
}
Do not include markdown code blocks or any other text outside the JSON.`;

  const userPrompt = `Original Prompt:
"${originalPrompt}"

Responses to Evaluate:
${responses.map(r => `--- MODEL: ${r.modelId} ---\n${r.text}\n`).join('\n')}`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 1024,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Claude Judge Error:', errorBody);
    throw new Error(`Claude API error (${response.status})`);
  }

  const data = await response.json();
  let text = data.content?.[0]?.text || '{}';
  
  // Cleanup possible markdown wrapper
  if (text.startsWith('```json')) text = text.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    const parsed = JSON.parse(text);
    return parsed.scores || {};
  } catch (e) {
    console.error('Failed to parse Claude judge JSON', text);
    const mock: Record<string, { accuracy: number; businessValue: number }> = {};
    responses.forEach(r => {
      mock[r.modelId] = { accuracy: 3, businessValue: 3 };
    });
    return mock;
  }
}

export async function generateReport(tools: AITool[]): Promise<string> {
  const scoredTools = tools.filter((t) => t.scores !== null);

  if (scoredTools.length === 0) {
    throw new Error('No scored tools available. Please score at least one tool before generating a report.');
  }

  if (!API_KEY || API_KEY === 'your_anthropic_api_key_here' || API_KEY.trim() === '') {
    // Fallback: generate a local report instead
    return generateLocalReport(scoredTools);
  }

  const toolDescriptions = scoredTools.map(buildToolSummary).join('\n\n');

  const systemPrompt = `You are an enterprise AI strategy advisor preparing a board-level report. 
Write in clear, professional language that a non-technical C-suite executive could read and act on.
Be specific with recommendations. Reference actual tool names and scores.
Format with markdown headings, bullet points, and bold key insights.`;

  const userPrompt = `Based on the following AI tool evaluations, generate a comprehensive executive summary report.

## Evaluation Criteria Weights
- Accuracy: 25%
- Business Value: 25%
- Data Privacy Compliance: 20%
- Cost Effectiveness: 15%
- Ease of Integration: 15%

## Evaluated Tools

${toolDescriptions}

Please generate a report with these sections:
1. **Executive Summary** — 2-3 sentence overview of findings
2. **Top Recommendations** — Ranked list with brief justification for each
3. **Per-Tool Analysis** — Key strengths and considerations for each tool
4. **Risk Considerations** — Any data privacy, cost, or integration risks to flag
5. **Next Steps** — Recommended actions for the team`;

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Claude API error (${response.status}): ${errorBody}`);
  }

  const data = await response.json();
  const text = data.content?.[0]?.text;
  if (!text) throw new Error('Empty response from Claude API');

  return text;
}

function generateLocalReport(tools: AITool[]): string {
  const ranked = tools
    .map((t) => ({ ...t, weighted: computeWeightedScore(t.scores!) }))
    .sort((a, b) => b.weighted - a.weighted);

  const topTool = ranked[0];
  const medals = ['🥇', '🥈', '🥉'];

  let report = `## Executive Summary\n\n`;
  report += `This evaluation assessed **${ranked.length} AI tool${ranked.length > 1 ? 's' : ''}** across five enterprise-critical criteria: Accuracy, Ease of Integration, Data Privacy Compliance, Cost Effectiveness, and Business Value. `;
  report += `**${topTool.name}** emerged as the top recommendation with a weighted score of **${topTool.weighted.toFixed(2)}/5.00**.\n\n`;

  report += `## Top Recommendations\n\n`;
  ranked.forEach((tool, i) => {
    const medal = medals[i] || `${i + 1}.`;
    report += `${medal} **${tool.name}** — Weighted Score: ${tool.weighted.toFixed(2)}/5.00\n`;
    const strengths: string[] = [];
    const scores = tool.scores!;
    if (scores.accuracy >= 4) strengths.push('high accuracy');
    if (scores.businessValue >= 4) strengths.push('strong business value');
    if (scores.dataPrivacy >= 4) strengths.push('excellent data privacy compliance');
    if (scores.costEffectiveness >= 4) strengths.push('cost-effective');
    if (scores.easeOfIntegration >= 4) strengths.push('easy to integrate');
    if (strengths.length > 0) {
      report += `   - Key strengths: ${strengths.join(', ')}\n`;
    }
    report += '\n';
  });

  report += `## Per-Tool Analysis\n\n`;
  ranked.forEach((tool) => {
    const scores = tool.scores!;
    report += `### ${tool.name}\n`;
    report += `- **Category:** ${CATEGORY_LABELS[tool.category]} | **Cost:** ${COST_TIER_LABELS[tool.costTier]}\n`;
    report += `- **Description:** ${tool.description}\n`;
    report += `- **Accuracy:** ${scores.accuracy}/5 | **Integration:** ${scores.easeOfIntegration}/5 | **Privacy:** ${scores.dataPrivacy}/5 | **Cost:** ${scores.costEffectiveness}/5 | **Business Value:** ${scores.businessValue}/5\n`;
    report += `- **Weighted Total:** ${tool.weighted.toFixed(2)}/5.00\n\n`;

    // Strengths
    const high = (Object.keys(scores) as (keyof ToolScores)[]).filter((k) => scores[k] >= 4);
    if (high.length > 0) {
      report += `**Strengths:** ${high.map((k) => CRITERIA_LABELS[k]).join(', ')}\n\n`;
    }
    // Concerns
    const low = (Object.keys(scores) as (keyof ToolScores)[]).filter((k) => scores[k] <= 2);
    if (low.length > 0) {
      report += `**Areas of Concern:** ${low.map((k) => CRITERIA_LABELS[k]).join(', ')}\n\n`;
    }
  });

  report += `## Risk Considerations\n\n`;
  const privacyRisks = ranked.filter((t) => t.scores!.dataPrivacy <= 3);
  if (privacyRisks.length > 0) {
    report += `- **Data Privacy:** ${privacyRisks.map((t) => t.name).join(', ')} scored 3 or below on data privacy compliance. Additional due diligence is recommended before handling sensitive data.\n`;
  }
  const costRisks = ranked.filter((t) => t.costTier === 'paid' && t.scores!.costEffectiveness <= 3);
  if (costRisks.length > 0) {
    report += `- **Cost:** ${costRisks.map((t) => t.name).join(', ')} are paid tools with moderate cost-effectiveness ratings. Evaluate TCO against alternatives.\n`;
  }
  if (privacyRisks.length === 0 && costRisks.length === 0) {
    report += `- No significant risks identified across evaluated tools.\n`;
  }

  report += `\n## Next Steps\n\n`;
  report += `1. **Shortlist** the top ${Math.min(2, ranked.length)} tool(s) for a pilot program\n`;
  report += `2. **Conduct vendor security reviews** for data privacy compliance validation\n`;
  report += `3. **Run a 30-day proof-of-concept** with a representative workload\n`;
  report += `4. **Gather user feedback** from pilot participants before final procurement\n`;

  report += `\n---\n*Report generated locally. Connect the Anthropic Claude API key in your .env file for AI-powered analysis.*\n`;

  return report;
}

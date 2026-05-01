import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, Trophy, ArrowUpDown, Trash2, History } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import ScoreHistoryModal from './ScoreHistoryModal';
import { evaluateResponses } from '../services/claude';
import { MODELS } from './LiveTest';
import type { AITool, ToolScores } from '../types';
import { CRITERIA_LABELS, CATEGORY_LABELS, COST_TIER_LABELS } from '../types';
import { computeWeightedScore, getScoreColor, getWeightedScoreColor, WEIGHTS } from '../utils/weights';

type SortKey = 'weighted' | keyof ToolScores | 'name';

const criteriaKeys: (keyof ToolScores)[] = [
  'accuracy',
  'easeOfIntegration',
  'dataPrivacy',
  'costEffectiveness',
  'businessValue',
];

function getRankEmoji(rank: number): string {
  if (rank === 0) return '🥇';
  if (rank === 1) return '🥈';
  if (rank === 2) return '🥉';
  return `#${rank + 1}`;
}

export default function ComparisonDashboard() {
  const { state, dispatch } = useAppContext();
  const [sortKey, setSortKey] = useState<SortKey>('weighted');
  const [sortAsc, setSortAsc] = useState(false);
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [selectedHistoryTool, setSelectedHistoryTool] = useState<AITool | null>(null);
  const [isScoring, setIsScoring] = useState(false);

  const pendingCount = state.pendingTests?.length || 0;

  const handleScoreQueue = async () => {
    if (pendingCount === 0) return;
    setIsScoring(true);

    try {
      // Aggregate test data per model
      const modelData: Record<string, { latencies: number[], accuracySum: number, bvSum: number, count: number, error?: string }> = {};

      for (const m of MODELS) {
        modelData[m.id] = { latencies: [], accuracySum: 0, bvSum: 0, count: 0 };
      }

      // We'll evaluate each test
      for (const test of state.pendingTests) {
        const validResponses = test.results
          .filter(r => !r.error && r.response)
          .map(r => ({ modelId: r.modelId, text: r.response }));

        const claudeScores = await evaluateResponses(test.prompt, validResponses);

        for (const res of test.results) {
           const md = modelData[res.modelId];
           if (!md) continue;

           if (res.error) {
             md.error = res.error;
             continue;
           }

           md.latencies.push(res.responseTimeMs);
           md.count++;

           if (claudeScores[res.modelId]) {
             md.accuracySum += claudeScores[res.modelId].accuracy;
             md.bvSum += claudeScores[res.modelId].businessValue;
           } else if (res.modelId === 'claude' && !claudeScores['claude']) {
             md.accuracySum += 5;
             md.bvSum += 5;
           } else {
             md.accuracySum += 3;
             md.bvSum += 3;
           }
        }
      }

      // Generate new AITool objects
      const newTools: AITool[] = MODELS.map(model => {
         const md = modelData[model.id];
         if (md.count === 0 && !md.error) return null;

         const avgLatency = md.count > 0 ? md.latencies.reduce((a,b)=>a+b, 0) / md.count : 0;
         const avgAccuracy = md.count > 0 ? Math.round(md.accuracySum / md.count) : 3;
         const avgBv = md.count > 0 ? Math.round(md.bvSum / md.count) : 3;

         let integration = 5;
         if (avgLatency > 1000) integration = 4;
         if (avgLatency > 2000) integration = 3;
         if (avgLatency > 3000) integration = 2;
         if (avgLatency > 4000) integration = 1;

         let cost = 3;
         if (model.id === 'groq' || model.id === 'deepseek') cost = 5;
         if (model.id === 'nemotron') cost = 4;

         let privacy = 3;
         if (model.id === 'claude') privacy = 4;

         const scores: ToolScores = {
           accuracy: avgAccuracy,
           businessValue: avgBv,
           costEffectiveness: cost,
           dataPrivacy: privacy,
           easeOfIntegration: integration
         };

         const weightedTotal = 
            (scores.accuracy * 0.25) +
            (scores.easeOfIntegration * 0.15) +
            (scores.dataPrivacy * 0.20) +
            (scores.costEffectiveness * 0.15) +
            (scores.businessValue * 0.25);

         // Check if tool already exists in state to preserve history
         const existing = state.tools.find(t => t.id === `auto-${model.id}`);
         const history = existing ? [...existing.scoreHistory] : [];
         history.push({ timestamp: new Date().toISOString(), scores, weightedTotal });

         return {
           id: `auto-${model.id}`,
           name: model.name,
           category: 'text-generation',
           costTier: cost === 5 ? 'free' : cost === 4 ? 'freemium' : 'paid',
           url: '',
           description: md.error ? `Error in recent test: ${md.error}` : `Aggregated latency: ${Math.round(avgLatency)}ms across ${md.count} benchmark(s).`,
           scores: md.error ? null : scores,
           scoreHistory: history,
           createdAt: existing ? existing.createdAt : new Date().toISOString()
         } as AITool;
      }).filter(Boolean) as AITool[];

      // Merge new tools with any non-auto tools (e.g., sample data if we want to keep it, but usually we just overwrite)
      // We will overwrite the tools to keep it clean.
      
      dispatch({ type: 'CLEAR_PENDING_TESTS' });
      dispatch({ type: 'LOAD_STATE', payload: { ...state, tools: newTools, pendingTests: [] } });
      
    } catch (e) {
      console.error(e);
    } finally {
      setIsScoring(false);
    }
  };

  const scoredTools = useMemo(() => {
    let tools = state.tools.filter((t) => t.scores !== null);

    if (filterCategory !== 'all') {
      tools = tools.filter((t) => t.category === filterCategory);
    }

    return tools
      .map((t) => ({ ...t, weighted: computeWeightedScore(t.scores!) }))
      .sort((a, b) => {
        let aVal: number | string;
        let bVal: number | string;

        if (sortKey === 'weighted') {
          aVal = a.weighted;
          bVal = b.weighted;
        } else if (sortKey === 'name') {
          aVal = a.name.toLowerCase();
          bVal = b.name.toLowerCase();
        } else {
          aVal = a.scores![sortKey];
          bVal = b.scores![sortKey];
        }

        if (typeof aVal === 'string' && typeof bVal === 'string') {
          return sortAsc ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
        }
        return sortAsc ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
      });
  }, [state.tools, sortKey, sortAsc, filterCategory]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const categories = useMemo(() => {
    const cats = new Set(state.tools.filter((t) => t.scores).map((t) => t.category));
    return Array.from(cats);
  }, [state.tools]);

  const handleDelete = (tool: AITool) => {
    if (confirm(`Delete "${tool.name}"?`)) {
      dispatch({ type: 'DELETE_TOOL', payload: tool.id });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
          <BarChart3 size={20} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
          Comparison Dashboard
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Side-by-side comparison of all evaluated tools with weighted scoring.
        </p>
      </div>

      {pendingCount > 0 && (
        <div className="glass-card" style={{ padding: '20px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderLeft: '4px solid #8b5cf6' }}>
          <div>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '4px' }}>Pending Benchmarks</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>You have {pendingCount} unscored test{pendingCount > 1 ? 's' : ''} in your queue.</p>
          </div>
          <button 
            className="btn-primary" 
            onClick={handleScoreQueue}
            disabled={isScoring}
            style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
          >
            {isScoring ? (
              <>
                <div style={{ animation: 'spin 1s linear infinite' }}><Trophy size={16} /></div>
                Scoring...
              </>
            ) : (
              <>
                <BarChart3 size={16} />
                Score {pendingCount} Test{pendingCount > 1 ? 's' : ''}
              </>
            )}
          </button>
        </div>
      )}

      {/* Filters */}
      {categories.length > 1 && (
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
          <button
            className={filterCategory === 'all' ? 'btn-primary' : 'btn-secondary'}
            style={{ padding: '6px 14px', fontSize: '0.8rem' }}
            onClick={() => setFilterCategory('all')}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              className={filterCategory === cat ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '6px 14px', fontSize: '0.8rem' }}
              onClick={() => setFilterCategory(cat)}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>
      )}

      {scoredTools.length === 0 ? (
        <div
          className="glass-card"
          style={{ padding: '40px', textAlign: 'center', color: 'var(--color-text-muted)' }}
        >
          <Trophy size={40} style={{ margin: '0 auto 16px', opacity: 0.4 }} />
          <p>No scored tools yet. Score some tools in the "Score Tool" tab to see comparisons.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="glass-card" style={{ overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table
                style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  fontSize: '0.85rem',
                }}
              >
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border-default)' }}>
                    <th style={{ ...thStyle, width: '50px' }}>#</th>
                    <th
                      style={{ ...thStyle, cursor: 'pointer', textAlign: 'left' }}
                      onClick={() => handleSort('name')}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        Tool
                        <ArrowUpDown size={12} />
                      </span>
                    </th>
                    {criteriaKeys.map((key) => (
                      <th
                        key={key}
                        style={{ ...thStyle, cursor: 'pointer', minWidth: '120px' }}
                        onClick={() => handleSort(key)}
                      >
                        <span
                          style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}
                          title={key === 'dataPrivacy' ? "Hardcoded based on public policies: Claude=4 (enterprise strict), Groq/DeepSeek/Nemotron=3 (standard)" : ""}
                        >
                          {CRITERIA_LABELS[key]}
                          <span style={{ fontSize: '0.6rem', opacity: 0.6 }}>
                            {(WEIGHTS[key] * 100).toFixed(0)}%
                          </span>
                          <ArrowUpDown size={10} />
                        </span>
                      </th>
                    ))}
                    <th
                      style={{ ...thStyle, cursor: 'pointer', minWidth: '100px' }}
                      onClick={() => handleSort('weighted')}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px', justifyContent: 'center' }}>
                        Total
                        <ArrowUpDown size={12} />
                      </span>
                    </th>
                    <th style={{ ...thStyle, width: '50px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {scoredTools.map((tool, idx) => (
                    <motion.tr
                      key={tool.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      style={{
                        borderBottom: '1px solid rgba(51, 65, 85, 0.3)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) =>
                        ((e.currentTarget as HTMLElement).style.background = 'rgba(59, 130, 246, 0.05)')
                      }
                      onMouseLeave={(e) =>
                        ((e.currentTarget as HTMLElement).style.background = 'transparent')
                      }
                    >
                      <td style={{ ...tdStyle, textAlign: 'center', fontSize: '1.1rem' }}>
                        {getRankEmoji(idx)}
                      </td>
                      <td style={tdStyle}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: `linear-gradient(135deg, ${getWeightedScoreColor(tool.weighted)}40, ${getWeightedScoreColor(tool.weighted)}10)`,
                              border: `1px solid ${getWeightedScoreColor(tool.weighted)}40`,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              color: getWeightedScoreColor(tool.weighted),
                              flexShrink: 0,
                            }}
                          >
                            {tool.name.charAt(0)}
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                                {tool.name}
                              </div>
                              <button
                                onClick={() => setSelectedHistoryTool(tool)}
                                style={{
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  color: 'var(--color-text-muted)',
                                  padding: '2px',
                                  borderRadius: '4px',
                                  display: 'flex',
                                  transition: 'all 0.15s ease',
                                }}
                                onMouseEnter={(e) => {
                                  (e.currentTarget as HTMLElement).style.color = '#60a5fa';
                                  (e.currentTarget as HTMLElement).style.background = 'rgba(96, 165, 250, 0.1)';
                                }}
                                onMouseLeave={(e) => {
                                  (e.currentTarget as HTMLElement).style.color = 'var(--color-text-muted)';
                                  (e.currentTarget as HTMLElement).style.background = 'none';
                                }}
                                title="View Scoring History"
                              >
                                <History size={13} />
                              </button>
                            </div>
                            <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                              <span
                                className={`badge badge-${tool.costTier}`}
                                style={{ fontSize: '0.6rem', padding: '1px 6px' }}
                              >
                                {COST_TIER_LABELS[tool.costTier]}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.6rem',
                                  color: 'var(--color-text-muted)',
                                }}
                              >
                                {CATEGORY_LABELS[tool.category]}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      {criteriaKeys.map((key) => {
                        const score = tool.scores![key];
                        return (
                          <td key={key} style={{ ...tdStyle, textAlign: 'center' }}>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                              <span
                                style={{
                                  fontWeight: 700,
                                  color: getScoreColor(score),
                                  fontSize: '0.95rem',
                                }}
                              >
                                {score}
                              </span>
                              <div className="score-bar" style={{ width: '60px' }}>
                                <div
                                  className="score-bar-fill"
                                  style={{
                                    width: `${(score / 5) * 100}%`,
                                    background: `linear-gradient(90deg, ${getScoreColor(score)}80, ${getScoreColor(score)})`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                        );
                      })}
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <span
                          style={{
                            fontSize: '1.15rem',
                            fontWeight: 800,
                            color: getWeightedScoreColor(tool.weighted),
                          }}
                        >
                          {tool.weighted.toFixed(2)}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, textAlign: 'center' }}>
                        <button
                          onClick={() => handleDelete(tool)}
                          style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--color-text-muted)',
                            padding: '4px',
                            borderRadius: '4px',
                            transition: 'color 0.15s ease',
                          }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLElement).style.color = '#f43f5e')}
                          onMouseLeave={(e) =>
                            ((e.currentTarget as HTMLElement).style.color = 'var(--color-text-muted)')
                          }
                          title="Delete tool"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Stats */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '16px',
              marginTop: '20px',
            }}
          >
            <StatCard label="Tools Evaluated" value={scoredTools.length.toString()} color="#3b82f6" />
            <StatCard
              label="Highest Score"
              value={scoredTools.length > 0 ? scoredTools[0].weighted.toFixed(2) : '—'}
              color="#10b981"
            />
            <StatCard
              label="Average Score"
              value={
                scoredTools.length > 0
                  ? (
                      scoredTools.reduce((sum, t) => sum + t.weighted, 0) / scoredTools.length
                    ).toFixed(2)
                  : '—'
              }
              color="#8b5cf6"
            />
          </div>
        </>
      )}

      {/* Score History Modal */}
      <AnimatePresence>
        {selectedHistoryTool && (
          <ScoreHistoryModal
            tool={selectedHistoryTool}
            onClose={() => setSelectedHistoryTool(null)}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div
      className="glass-card glass-card-hover"
      style={{ padding: '20px', textAlign: 'center' }}
    >
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
      <div
        style={{
          fontSize: '0.7rem',
          color: 'var(--color-text-muted)',
          marginTop: '6px',
          textTransform: 'uppercase',
          letterSpacing: '0.05em',
          fontWeight: 500,
        }}
      >
        {label}
      </div>
    </div>
  );
}

const thStyle: React.CSSProperties = {
  padding: '14px 12px',
  fontSize: '0.7rem',
  fontWeight: 600,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--color-text-muted)',
  textAlign: 'center',
  whiteSpace: 'nowrap',
};

const tdStyle: React.CSSProperties = {
  padding: '14px 12px',
};

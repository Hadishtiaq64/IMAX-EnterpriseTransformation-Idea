import { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, Sparkles, Loader2, AlertTriangle } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { generateReport } from '../services/claude';
import ExportShare from './ExportShare';

export default function SummaryReport() {
  const { state, dispatch } = useAppContext();
  const reportRef = useRef<HTMLDivElement>(null);
  const { report, reportLoading } = state;
  const scoredTools = state.tools.filter((t) => t.scores !== null);

  const handleGenerate = async () => {
    dispatch({ type: 'SET_REPORT_LOADING', payload: true });
    dispatch({ type: 'SET_REPORT', payload: null });

    try {
      const text = await generateReport(state.tools);
      dispatch({ type: 'SET_REPORT', payload: text });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An unknown error occurred';
      dispatch({ type: 'SET_REPORT', payload: `**Error generating report:**\n\n${msg}` });
    } finally {
      dispatch({ type: 'SET_REPORT_LOADING', payload: false });
    }
  };

  // Simple markdown renderer
  const renderMarkdown = (md: string) => {
    const lines = md.split('\n');
    const elements: JSX.Element[] = [];
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = () => {
      if (listItems.length > 0 && listType) {
        const Tag = listType;
        elements.push(
          <Tag key={`list-${elements.length}`}>
            {listItems.map((item, i) => (
              <li key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(item) }} />
            ))}
          </Tag>
        );
        listItems = [];
        listType = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Headings
      if (line.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(line.slice(3)) }} />
        );
        continue;
      }
      if (line.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(line.slice(4)) }} />
        );
        continue;
      }

      // Horizontal rule
      if (line.match(/^---+$/)) {
        flushList();
        elements.push(<hr key={i} style={{ border: 'none', borderTop: '1px solid var(--color-border-default)', margin: '16px 0' }} />);
        continue;
      }

      // Unordered list
      if (line.match(/^\s*[-*]\s+/)) {
        if (listType !== 'ul') flushList();
        listType = 'ul';
        listItems.push(line.replace(/^\s*[-*]\s+/, ''));
        continue;
      }

      // Ordered list
      if (line.match(/^\s*\d+\.\s+/)) {
        if (listType !== 'ol') flushList();
        listType = 'ol';
        listItems.push(line.replace(/^\s*\d+\.\s+/, ''));
        continue;
      }

      flushList();

      // Empty line
      if (line.trim() === '') continue;

      // Paragraph
      elements.push(
        <p key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(line) }} />
      );
    }

    flushList();
    return elements;
  };

  const inlineFormat = (text: string): string => {
    return text
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code style="background:rgba(59,130,246,0.15);padding:1px 5px;border-radius:3px;font-size:0.85em">$1</code>');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
          <FileText size={20} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
          Executive Summary Report
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Generate a boardroom-ready analysis powered by AI.
        </p>
      </div>

      {/* Generate Button */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
              {scoredTools.length} tool{scoredTools.length !== 1 ? 's' : ''} ready for analysis
            </div>
            {!import.meta.env.VITE_ANTHROPIC_API_KEY && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px', fontSize: '0.75rem', color: '#f59e0b' }}>
                <AlertTriangle size={12} />
                No API key configured — will use local report generation
              </div>
            )}
          </div>
          <button
            className="btn-primary"
            onClick={handleGenerate}
            disabled={reportLoading || scoredTools.length === 0}
            id="generate-report"
          >
            {reportLoading ? (
              <>
                <Loader2
                  size={16}
                  style={{
                    verticalAlign: 'middle',
                    marginRight: '8px',
                    animation: 'spin 1s linear infinite',
                  }}
                />
                Generating...
              </>
            ) : (
              <>
                <Sparkles size={16} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Generate Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      <AnimatePresence>
        {reportLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="glass-card"
            style={{ padding: '32px' }}
          >
            {[...Array(6)].map((_, i) => (
              <div key={i} style={{ marginBottom: '16px' }}>
                <div
                  className="skeleton"
                  style={{
                    height: i === 0 ? '24px' : '14px',
                    width: i === 0 ? '40%' : `${70 + Math.random() * 30}%`,
                    marginBottom: '8px',
                  }}
                />
                {i === 0 && <div style={{ height: '8px' }} />}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Content */}
      <AnimatePresence>
        {report && !reportLoading && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div
              className="glass-card"
              style={{ padding: '40px' }}
              ref={reportRef}
              id="report-content"
            >
              {/* Cover Page / Branding */}
              <div style={{ marginBottom: '40px', borderBottom: '2px solid rgba(59, 130, 246, 0.3)', paddingBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '24px' }}>
                  <div
                    style={{
                      width: '40px',
                      height: '40px',
                      background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                      borderRadius: '8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 800,
                      fontSize: '0.8rem',
                      letterSpacing: '1px'
                    }}
                  >
                    IMAX
                  </div>
                  <div style={{ fontSize: '1.2rem', fontWeight: 700, color: '#f1f5f9', letterSpacing: '-0.02em' }}>
                    Enterprise
                  </div>
                </div>
                <h1 style={{ fontSize: '2rem', fontWeight: 800, margin: '0 0 16px', color: '#f1f5f9' }}>
                  AI Tool Evaluation Report
                </h1>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.85rem' }}>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', marginBottom: '4px' }}>Prepared for</div>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>IMAX Corporation</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', marginBottom: '4px' }}>Prepared by</div>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>Abdul-Hadi Ishtiaq</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--color-text-muted)', marginBottom: '4px' }}>Date</div>
                    <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>
                      {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="report-content">{renderMarkdown(report)}</div>
            </div>

            {/* Export Options */}
            <div style={{ marginTop: '20px' }}>
              <ExportShare report={report} reportRef={reportRef} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </motion.div>
  );
}

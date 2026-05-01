import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, Send, Clock, FileText, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

interface ModelConfig {
  id: string;
  name: string;
  provider: string;
  color: string;
  envKey: string;
  endpoint: string;
  buildRequest: (prompt: string, apiKey: string) => { url: string; init: RequestInit };
  parseResponse: (data: unknown) => string;
}

interface ModelResult {
  modelId: string;
  response: string;
  responseTimeMs: number;
  wordCount: number;
  error?: string;
  loading: boolean;
}

export const MODELS: ModelConfig[] = [
  {
    id: 'claude',
    name: 'Claude Sonnet 4.6',
    provider: 'Anthropic',
    color: '#cc785c',
    envKey: 'VITE_ANTHROPIC_API_KEY',
    endpoint: 'https://api.anthropic.com/v1/messages',
    buildRequest: (prompt: string, apiKey: string) => ({
      url: 'https://api.anthropic.com/v1/messages',
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: 'claude-sonnet-4-6',
          max_tokens: 1024,
          messages: [{ role: 'user', content: prompt }],
        }),
      },
    }),
    parseResponse: (data: unknown) => {
      const d = data as { content?: { text?: string }[] };
      return d?.content?.[0]?.text || 'No response';
    },
  },
  {
    id: 'nemotron',
    name: 'Nemotron 30B Reasoning',
    provider: 'Nvidia (via OpenRouter)',
    color: '#76b900',
    envKey: 'VITE_GEMINI_API_KEY', // Kept same so you don't have to change your .env
    endpoint: 'Dynamic (Google or OpenRouter)',
    buildRequest: (prompt: string, apiKey: string) => {
      if (apiKey.startsWith('sk-or-')) {
        return {
          url: 'https://openrouter.ai/api/v1/chat/completions',
          init: {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
            } as Record<string, string>,
            body: JSON.stringify({
              model: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free', // Free Nvidia model on OpenRouter
              messages: [{ role: 'user', content: prompt }],
            }),
          },
        };
      }
      return {
        url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        init: {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' } as Record<string, string>,
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        },
      };
    },
    parseResponse: (data: unknown) => {
      // Check for OpenAI-compatible response first (OpenRouter)
      const orData = data as { choices?: { message?: { content?: string } }[] };
      if (orData?.choices?.[0]?.message?.content) {
        return orData.choices[0].message.content;
      }
      // Fallback to Google native format
      const gData = data as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      return gData?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response';
    },
  },
  {
    id: 'groq',
    name: 'Llama 3.3 70B',
    provider: 'Groq',
    color: '#f55036',
    envKey: 'VITE_GROQ_API_KEY',
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    buildRequest: (prompt: string, apiKey: string) => ({
      url: 'https://api.groq.com/openai/v1/chat/completions',
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 1024,
        }),
      },
    }),
    parseResponse: (data: unknown) => {
      const d = data as { choices?: { message?: { content?: string } }[] };
      return d?.choices?.[0]?.message?.content || 'No response';
    },
  },
  {
    id: 'deepseek',
    name: 'DeepSeek V3',
    provider: 'DeepSeek',
    color: '#00d4aa',
    envKey: 'VITE_DEEPSEEK_API_KEY',
    endpoint: 'https://api.deepseek.com/chat/completions',
    buildRequest: (prompt: string, apiKey: string) => ({
      url: 'https://api.deepseek.com/chat/completions',
      init: {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 1024,
        }),
      },
    }),
    parseResponse: (data: unknown) => {
      const d = data as { choices?: { message?: { content?: string } }[] };
      return d?.choices?.[0]?.message?.content || 'No response';
    },
  },
];

function getApiKey(envKey: string): string {
  return (import.meta.env[envKey] as string) || '';
}

export default function LiveTest() {
  const { dispatch } = useAppContext();
  const [prompt, setPrompt] = useState('');
  const [results, setResults] = useState<ModelResult[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const missingKeys = MODELS.filter((m) => !getApiKey(m.envKey));

  const handleSend = async () => {
    if (!prompt.trim() || isRunning) return;

    setIsRunning(true);

    // Initialize all results as loading
    const initialResults: ModelResult[] = MODELS.map((m) => ({
      modelId: m.id,
      response: '',
      responseTimeMs: 0,
      wordCount: 0,
      loading: true,
      error: !getApiKey(m.envKey) ? `No API key configured (${m.envKey})` : undefined,
    }));
    setResults(initialResults);

    // Fire all requests simultaneously
    const promises = MODELS.map(async (model) => {
      const apiKey = getApiKey(model.envKey);
      if (!apiKey) {
        return {
          modelId: model.id,
          response: '',
          responseTimeMs: 0,
          wordCount: 0,
          error: `No API key set in .env for ${model.envKey}`,
          loading: false,
        } as ModelResult;
      }

      const start = performance.now();
      try {
        const { url, init } = model.buildRequest(prompt.trim(), apiKey);
        const res = await fetch(url, init);
        const elapsed = Math.round(performance.now() - start);

        if (!res.ok) {
          const errText = await res.text();
          return {
            modelId: model.id,
            response: '',
            responseTimeMs: elapsed,
            wordCount: 0,
            error: `HTTP ${res.status}: ${errText.slice(0, 200)}`,
            loading: false,
          } as ModelResult;
        }

        const data = await res.json();
        const text = model.parseResponse(data);
        return {
          modelId: model.id,
          response: text,
          responseTimeMs: elapsed,
          wordCount: text.split(/\s+/).filter(Boolean).length,
          loading: false,
        } as ModelResult;
      } catch (err) {
        const elapsed = Math.round(performance.now() - start);
        return {
          modelId: model.id,
          response: '',
          responseTimeMs: elapsed,
          wordCount: 0,
          error: err instanceof Error ? err.message : 'Unknown error',
          loading: false,
        } as ModelResult;
      }
    });

    // Stream results as they complete
    for (const promise of promises) {
      promise.then((result) => {
        setResults((prev) => prev.map((r) => (r.modelId === result.modelId ? result : r)));
      });
    }

    const finalResults = await Promise.all(promises);
    setIsRunning(false);

    // Save to pending queue
    const validResults = finalResults.filter(r => r !== null && r !== undefined);
    
    dispatch({
      type: 'ADD_PENDING_TEST',
      payload: {
        id: `test-${Date.now()}`,
        prompt: prompt.trim(),
        timestamp: new Date().toISOString(),
        results: validResults
      }
    });

    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 3000);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>
          <Zap size={20} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#60a5fa' }} />
          Live API Testing
        </h2>
        <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
          Send a prompt to multiple AI models simultaneously and compare responses side by side.
        </p>
      </div>

      {/* Missing Keys Warning */}
      {missingKeys.length > 0 && (
        <div
          className="glass-card"
          style={{
            padding: '16px 20px',
            marginBottom: '20px',
            borderColor: 'rgba(245, 158, 11, 0.3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', color: '#f59e0b' }}>
            <AlertTriangle size={14} />
            Missing API keys for: {missingKeys.map((m) => m.name).join(', ')}. Add them to your{' '}
            <code style={{ background: 'rgba(59,130,246,0.15)', padding: '1px 5px', borderRadius: '3px' }}>.env</code> file.
          </div>
        </div>
      )}

      {/* Prompt Input */}
      <div className="glass-card" style={{ padding: '24px', marginBottom: '24px' }}>
        <label className="label-text" htmlFor="live-test-prompt">
          Test Prompt
        </label>
        <textarea
          id="live-test-prompt"
          className="input-field"
          placeholder="e.g. Explain the benefits of adopting AI tools in enterprise workflows, in 3 bullet points."
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          style={{ resize: 'vertical', minHeight: '80px', marginBottom: '16px' }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSend();
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>
            Ctrl+Enter to send • Responses compared side by side
          </span>
          <button
            className="btn-primary"
            onClick={handleSend}
            disabled={!prompt.trim() || isRunning}
            id="send-prompt"
          >
            {isRunning ? (
              <>
                <Loader2 size={16} style={{ verticalAlign: 'middle', marginRight: '8px', animation: 'spin 1s linear infinite' }} />
                Firing Prompts...
              </>
            ) : justSaved ? (
              <>
                <CheckCircle2 size={16} style={{ verticalAlign: 'middle', marginRight: '8px', color: '#10b981' }} />
                Saved to Queue!
              </>
            ) : (
              <>
                <Send size={16} style={{ verticalAlign: 'middle', marginRight: '8px' }} />
                Test Prompts
              </>
            )}
          </button>
        </div>
      </div>

      {/* Model Cards */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {MODELS.map((m) => (
          <div
            key={m.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '6px',
              background: `${m.color}15`,
              border: `1px solid ${m.color}30`,
              fontSize: '0.7rem',
              fontWeight: 600,
              color: m.color,
            }}
          >
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: m.color }} />
            {m.provider} — {m.name}
          </div>
        ))}
      </div>

      {/* Results Grid */}
      <AnimatePresence>
        {results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
              gap: '16px',
            }}
          >
            {MODELS.map((model) => {
              const result = results.find((r) => r.modelId === model.id);
              if (!result) return null;

              return (
                <motion.div
                  key={model.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="glass-card"
                  style={{ padding: '0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                >
                  {/* Card Header */}
                  <div
                    style={{
                      padding: '14px 20px',
                      borderBottom: `1px solid ${model.color}25`,
                      background: `linear-gradient(135deg, ${model.color}08 0%, transparent 100%)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '8px',
                          background: `${model.color}20`,
                          border: `1px solid ${model.color}40`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.8rem',
                          fontWeight: 800,
                          color: model.color,
                        }}
                      >
                        {model.name.charAt(0)}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{model.name}</div>
                        <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)' }}>{model.provider}</div>
                      </div>
                    </div>
                    {!result.loading && !result.error && (
                      <div style={{ display: 'flex', gap: '12px', fontSize: '0.7rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: model.color }}>
                          <Clock size={11} />
                          {result.responseTimeMs}ms
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--color-text-muted)' }}>
                          <FileText size={11} />
                          {result.wordCount} words
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div style={{ padding: '16px 20px', flex: 1, minHeight: '150px' }}>
                    {result.loading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {[...Array(4)].map((_, i) => (
                          <div
                            key={i}
                            className="skeleton"
                            style={{ height: '14px', width: `${70 + Math.random() * 30}%` }}
                          />
                        ))}
                      </div>
                    ) : result.error ? (
                      <div style={{ color: '#f43f5e', fontSize: '0.8rem' }}>
                        <AlertTriangle size={14} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
                        {result.error}
                      </div>
                    ) : (
                      <div
                        style={{
                          fontSize: '0.83rem',
                          color: 'var(--color-text-secondary)',
                          lineHeight: 1.65,
                          whiteSpace: 'pre-wrap',
                          maxHeight: '300px',
                          overflowY: 'auto',
                        }}
                      >
                        {result.response}
                      </div>
                    )}
                  </div>

                </motion.div>
              );
            })}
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

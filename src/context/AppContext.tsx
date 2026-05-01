import React, { createContext, useContext, useReducer, useEffect, type ReactNode } from 'react';
import type { AITool, ToolScores, ScoreHistoryEntry } from '../types';
import { sampleTools } from '../utils/sampleData';

// State
interface AppState {
  tools: AITool[];
  report: string | null;
  reportLoading: boolean;
  pendingTests: import('../types').PendingTest[];
}

// Actions
type AppAction =
  | { type: 'ADD_TOOL'; payload: Omit<AITool, 'id' | 'createdAt' | 'scores'> }
  | { type: 'UPDATE_SCORES'; payload: { id: string; scores: ToolScores } }
  | { type: 'DELETE_TOOL'; payload: string }
  | { type: 'SET_REPORT'; payload: string | null }
  | { type: 'SET_REPORT_LOADING'; payload: boolean }
  | { type: 'ADD_PENDING_TEST'; payload: import('../types').PendingTest }
  | { type: 'CLEAR_PENDING_TESTS' }
  | { type: 'LOAD_STATE'; payload: AppState };

const STORAGE_KEY = 'imax-ai-evaluator-state-v3';

function loadFromStorage(): AppState | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // ignore parse errors
  }
  return null;
}

function saveToStorage(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

const initialState: AppState = {
  tools: sampleTools,
  report: null,
  reportLoading: false,
  pendingTests: [],
};

function reducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'ADD_TOOL': {
      const newTool: AITool = {
        ...action.payload,
        id: `tool-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        scores: null,
        scoreHistory: [],
        createdAt: new Date().toISOString(),
      };
      return { ...state, tools: [...state.tools, newTool] };
    }
    case 'UPDATE_SCORES': {
      return {
        ...state,
        tools: state.tools.map((t) => {
          if (t.id !== action.payload.id) return t;
          const newScores = action.payload.scores;
          const entry: ScoreHistoryEntry = {
            timestamp: new Date().toISOString(),
            scores: newScores,
            weightedTotal: Object.entries(newScores).reduce((sum, [key, val]) => {
              const weights: Record<string, number> = { accuracy: 0.25, easeOfIntegration: 0.15, dataPrivacy: 0.20, costEffectiveness: 0.15, businessValue: 0.25 };
              return sum + (val as number) * (weights[key] || 0);
            }, 0),
          };
          return {
            ...t,
            scores: newScores,
            scoreHistory: [...(t.scoreHistory || []), entry],
          };
        }),
      };
    }
    case 'DELETE_TOOL':
      return { ...state, tools: state.tools.filter((t) => t.id !== action.payload) };
    case 'SET_REPORT':
      return { ...state, report: action.payload };
    case 'SET_REPORT_LOADING':
      return { ...state, reportLoading: action.payload };
    case 'ADD_PENDING_TEST':
      return { ...state, pendingTests: [...state.pendingTests, action.payload] };
    case 'CLEAR_PENDING_TESTS':
      return { ...state, pendingTests: [] };
    case 'LOAD_STATE':
      return action.payload;
    default:
      return state;
  }
}

// Context
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState, (init) => {
    const stored = loadFromStorage();
    if (stored) {
      if (!stored.pendingTests) stored.pendingTests = [];
      return stored;
    }
    return init;
  });

  // Persist on every state change
  useEffect(() => {
    saveToStorage(state);
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}

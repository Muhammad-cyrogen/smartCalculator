import { useCallback, useEffect, useState } from 'react';

export type HistoryMode = 'calc' | 'voice' | 'ai';

export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  mode: HistoryMode;
  timestamp: number;
}

const STORAGE_KEY = 'smart_calc_history_v2';
const MAX_ITEMS = 200;

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as HistoryItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback((expression: string, result: string, mode: HistoryMode = 'calc') => {
    const entry: HistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      expression,
      result,
      mode,
      timestamp: Date.now(),
    };
    setItems((prev) => [entry, ...prev].slice(0, MAX_ITEMS));
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setItems([]);
  }, []);

  return { items, addItem, removeItem, clearAll };
}

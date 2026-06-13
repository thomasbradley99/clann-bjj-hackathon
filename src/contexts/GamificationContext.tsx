'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Toast {
  id: string;
  type: 'xp' | 'medal' | 'level';
  message: string;
  amount?: number;
  medalIcon?: string;
}

interface GamificationContextType {
  toasts: Toast[];
  showXP: (amount: number, message: string) => void;
  showMedal: (message: string, icon: string) => void;
  showLevelUp: (message: string) => void;
  dismiss: (id: string) => void;
}

const GamificationContext = createContext<GamificationContextType | undefined>(undefined);

export function GamificationProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showXP = (amount: number, message: string) => {
    const id = `xp-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type: 'xp', amount, message }]);
    
    // Auto-dismiss after 3 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  const showMedal = (message: string, icon: string) => {
    const id = `medal-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type: 'medal', message, medalIcon: icon }]);
    
    // Auto-dismiss after 5 seconds (medals are more important)
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const showLevelUp = (message: string) => {
    const id = `level-${Date.now()}-${Math.random()}`;
    setToasts(prev => [...prev, { id, type: 'level', message }]);
    
    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  const dismiss = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <GamificationContext.Provider value={{ toasts, showXP, showMedal, showLevelUp, dismiss }}>
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamification() {
  const context = useContext(GamificationContext);
  if (!context) {
    throw new Error('useGamification must be used within GamificationProvider');
  }
  return context;
}


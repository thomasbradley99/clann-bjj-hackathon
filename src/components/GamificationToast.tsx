'use client';

import { useGamification } from '@/contexts/GamificationContext';

export function GamificationToast() {
  const { toasts, dismiss } = useGamification();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[200] space-y-2">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className="bg-black border-4 border-[#FFD700] p-4 shadow-lg min-w-[300px] animate-in slide-in-from-right"
        >
          <div className="flex items-center gap-3">
            {toast.type === 'xp' && (
              <>
                <div className="text-3xl">⚡</div>
                <div className="flex-1">
                  <div className="font-display text-lg text-[#FFD700]">
                    +{toast.amount} XP
                  </div>
                  <div className="font-display text-sm text-[#FFD700]/70">
                    {toast.message}
                  </div>
                </div>
              </>
            )}
            {toast.type === 'medal' && (
              <>
                <div className="text-3xl">{toast.medalIcon}</div>
                <div className="flex-1">
                  <div className="font-display text-lg text-[#FFD700]">
                    Medal Unlocked!
                  </div>
                  <div className="font-display text-sm text-[#FFD700]/70">
                    {toast.message}
                  </div>
                </div>
              </>
            )}
            {toast.type === 'level' && (
              <>
                <div className="text-3xl">🎉</div>
                <div className="flex-1">
                  <div className="font-display text-lg text-[#FFD700]">
                    Level Up!
                  </div>
                  <div className="font-display text-sm text-[#FFD700]/70">
                    {toast.message}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}


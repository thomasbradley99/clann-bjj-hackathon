'use client';

import { useState, useEffect } from 'react';
import { Challenge } from '@/lib/gamification';

interface AnimatedChallengeCardProps {
  challenge: Challenge & { achievable?: boolean };
  onClaim: () => Promise<void>;
}

export default function AnimatedChallengeCard({ challenge, onClaim }: AnimatedChallengeCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [showParticles, setShowParticles] = useState(false);
  const [progressWidth, setProgressWidth] = useState(0);

  const isAchievable = challenge.achievable !== false;
  const progressPercent = (challenge.progress / challenge.target) * 100;
  const isCompleted = challenge.completed && !challenge.claimed;

  // Animate progress bar on mount/update
  useEffect(() => {
    const timer = setTimeout(() => {
      setProgressWidth(progressPercent);
    }, 100);
    return () => clearTimeout(timer);
  }, [progressPercent]);

  const handleClaim = async () => {
    if (!isCompleted) {
      return;
    }
    
    setIsClaiming(true);
    setShowParticles(true);
    try {
      await onClaim();
      setTimeout(() => setShowParticles(false), 2000);
    } catch (error: any) {
      setShowParticles(false);
      const errorMessage = error?.message || 'Failed to claim challenge';
      console.error('Claim error:', errorMessage);
      // Error is already handled in parent component
      throw error;
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <div
      className={`relative p-4 rounded-lg border transition-all duration-500 ${
        !isAchievable
          ? 'border-[#FFD700]/10 bg-black/40 opacity-40'
          : challenge.completed 
          ? 'border-[#FFD700]/40 bg-[#FFD700]/5 hover:border-[#FFD700]/60 hover:bg-[#FFD700]/10 hover:shadow-[0_0_30px_rgba(255,215,0,0.3)]' 
          : 'border-[#FFD700]/20 bg-black/60 hover:border-[#FFD700]/40 hover:bg-black/80 hover:shadow-[0_0_20px_rgba(255,215,0,0.2)]'
      } ${isHovered && isAchievable ? 'scale-[1.02]' : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        transform: isHovered && isAchievable 
          ? `perspective(1000px) rotateX(${isHovered ? 2 : 0}deg) translateZ(5px)` 
          : 'perspective(1000px) rotateX(0deg) translateZ(0px)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)'
      }}
    >
      {/* Particle effect overlay */}
      {showParticles && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-lg">
          {[...Array(20)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-[#FFD700] rounded-full animate-ping"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${i * 0.1}s`,
                animationDuration: `${0.5 + Math.random() * 0.5}s`
              }}
            />
          ))}
        </div>
      )}

      {/* Pulse glow for completed challenges */}
      {isCompleted && (
        <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-[#FFD700]/20 via-[#FFD700]/10 to-transparent animate-pulse opacity-50" />
      )}

      <div className="relative z-10">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-start gap-3 flex-1">
            <div className={`text-xs font-medium text-[#FFD700]/50 mt-1 uppercase tracking-wider bg-[#FFD700]/10 px-2 py-1 rounded transition-all ${
              isHovered && isAchievable ? 'bg-[#FFD700]/20 scale-110' : ''
            }`}>
              {challenge.type === 'daily' ? 'D' : challenge.type === 'weekly' ? 'W' : 'L'}
            </div>
            <div className="flex-1">
              <div className={`text-base font-semibold mb-1 transition-all ${
                !isAchievable ? 'text-[#FFD700]/30' : 'text-white'
              } ${isHovered && isAchievable ? 'text-[#FFD700]' : ''}`}>
                {challenge.name}
              </div>
              <div className={`text-sm transition-all ${
                !isAchievable ? 'text-[#FFD700]/20' : 'text-[#FFD700]/70'
              }`}>
                {challenge.description}
              </div>
            </div>
          </div>
          <div className="text-right ml-4">
            <div className={`text-lg font-bold transition-all ${
              !isAchievable ? 'text-[#FFD700]/20' : 'text-[#FFD700]'
            } ${isHovered && isAchievable ? 'scale-110 text-[#FFE135]' : ''}`}>
              +{challenge.xpReward}
            </div>
            <div className={`text-xs transition-all ${
              !isAchievable ? 'text-[#FFD700]/10' : 'text-[#FFD700]/50'
            }`}>XP</div>
            {challenge.completed && challenge.claimed && (
              <div className="mt-1 text-xs text-green-400 font-medium flex items-center gap-1 animate-fade-in">
                <svg className="w-3 h-3 animate-spin-slow" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                Claimed
              </div>
            )}
          </div>
        </div>

        {/* Animated progress bar */}
        <div className="flex items-center gap-3">
          <div className={`flex-1 h-2 rounded-full overflow-hidden relative ${
            !isAchievable ? 'bg-black/40 border border-[#FFD700]/5' : 'bg-black/80 border border-[#FFD700]/20'
          }`}>
            {/* Animated gradient background */}
            {isAchievable && (
              <div 
                className="absolute inset-0 bg-gradient-to-r from-[#FFD700] via-[#FFE135] to-[#FFD700] opacity-20 animate-shimmer"
                style={{
                  backgroundSize: '200% 100%',
                  animation: 'shimmer 3s ease-in-out infinite'
                }}
              />
            )}
            
            {/* Progress fill with animated gradient */}
            <div
              className={`h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden ${
                !isAchievable 
                  ? 'bg-[#FFD700]/10' 
                  : challenge.completed 
                  ? 'bg-gradient-to-r from-[#FFD700] via-[#FFE135] to-[#FFD700]' 
                  : 'bg-gradient-to-r from-[#FFD700]/80 to-[#FFE135]'
              }`}
              style={{
                width: `${progressWidth}%`,
                boxShadow: challenge.completed 
                  ? '0 0 10px rgba(255, 176, 0, 0.5), inset 0 0 10px rgba(255, 192, 64, 0.3)'
                  : 'none'
              }}
            >
              {/* Animated shine effect */}
              {isAchievable && progressWidth > 0 && (
                <div 
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-shine"
                  style={{
                    animation: 'shine 2s ease-in-out infinite'
                  }}
                />
              )}
            </div>
          </div>
          <div className={`text-xs font-medium min-w-[60px] text-right transition-all ${
            !isAchievable ? 'text-[#FFD700]/20' : 'text-[#FFD700]/70'
          }`}>
            {challenge.progress} / {challenge.target}
          </div>
        </div>

        {/* Claim button with animation */}
        {isCompleted && (
          <button
            onClick={handleClaim}
            disabled={isClaiming}
            className={`mt-3 w-full font-semibold py-2 px-4 rounded-lg transition-all duration-300 relative overflow-hidden ${
              isClaiming
                ? 'bg-[#FFD700]/50 cursor-wait'
                : 'bg-gradient-to-r from-[#FFD700] to-[#FFE135] hover:from-[#FFE135] hover:to-[#FFD700] text-black hover:shadow-[0_0_20px_rgba(255,215,0,0.6)] hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            {isClaiming ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Claiming...
              </span>
            ) : (
              <>
                <span className="relative z-10">Claim +{challenge.xpReward} XP</span>
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
              </>
            )}
          </button>
        )}

        {!isAchievable && (
          <div className="mt-2 text-xs text-[#FFD700]/30 text-center animate-pulse">
            Keep going to unlock this challenge
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes shimmer {
          0% { background-position: -200% 0; }
          100% { background-position: 200% 0; }
        }
        
        @keyframes shine {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }

        @keyframes fade-in {
          from { opacity: 0; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }

        .animate-shimmer {
          animation: shimmer 3s ease-in-out infinite;
        }

        .animate-shine {
          animation: shine 2s ease-in-out infinite;
        }

        .animate-fade-in {
          animation: fade-in 0.3s ease-out;
        }

        .animate-spin-slow {
          animation: spin 3s linear infinite;
        }
      `}</style>
    </div>
  );
}


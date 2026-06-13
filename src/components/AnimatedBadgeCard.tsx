'use client';

import { useState } from 'react';
import { XPBooster } from '@/lib/gamification';

interface AnimatedBadgeCardProps {
  booster: XPBooster & { achievable?: boolean };
  onClaim: () => Promise<void>;
}

export default function AnimatedBadgeCard({ booster, onClaim }: AnimatedBadgeCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [showParticles, setShowParticles] = useState(false);

  const isAchievable = booster.achievable !== false;
  const isCompleted = booster.completed && !booster.claimed;
  const isLocked = !booster.completed;
  const progressPercent = (booster.progress / booster.target) * 100;

  const getRarityGlow = () => {
    switch (booster.rarity) {
      case 'legendary': return 'shadow-[0_0_20px_rgba(255,215,0,0.6)]';
      case 'epic': return 'shadow-[0_0_15px_rgba(255,215,0,0.4)]';
      case 'rare': return 'shadow-[0_0_10px_rgba(255,215,0,0.3)]';
      default: return 'shadow-[0_0_5px_rgba(255,215,0,0.2)]';
    }
  };

  const getRarityBorder = () => {
    switch (booster.rarity) {
      case 'legendary': return 'border-2 border-[#FFD700]';
      case 'epic': return 'border-2 border-[#FFD700]/80';
      case 'rare': return 'border border-[#FFD700]/60';
      default: return 'border border-[#FFD700]/40';
    }
  };

  const handleClaim = async () => {
    if (!isCompleted) return;
    
    setIsClaiming(true);
    setShowParticles(true);
    try {
      await onClaim();
      setTimeout(() => setShowParticles(false), 2000);
    } catch (error) {
      setShowParticles(false);
      throw error;
    } finally {
      setIsClaiming(false);
    }
  };

  return (
    <div
      className={`relative group cursor-pointer transition-all duration-300 ${
        isLocked ? 'opacity-50' : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={isCompleted ? handleClaim : undefined}
    >
      {/* Badge Container */}
      <div
        className={`relative w-32 h-32 rounded-2xl flex flex-col items-center justify-center transition-all duration-300 ${
          isLocked
            ? 'bg-black/60 border-2 border-[#FFD700]/10'
            : isCompleted
            ? `bg-gradient-to-br from-[#FFD700]/20 to-[#FFD700]/5 ${getRarityBorder()} ${getRarityGlow()}`
            : `bg-gradient-to-br from-[#FFD700]/10 to-black/60 border-2 border-[#FFD700]/30`
        } ${isHovered && !isLocked ? 'scale-110 -translate-y-2' : ''}`}
      >
        {/* Particle effect */}
        {showParticles && (
          <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
            {[...Array(15)].map((_, i) => (
              <div
                key={i}
                className="absolute w-1.5 h-1.5 bg-[#FFD700] rounded-full animate-ping"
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

        {/* Pulse glow for completed badges */}
        {isCompleted && (
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-[#FFD700]/30 via-[#FFD700]/10 to-transparent animate-pulse opacity-50" />
        )}

        {/* Lock icon for locked badges */}
        {isLocked && (
          <div className="absolute top-2 right-2 text-[#FFD700]/30">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}

        {/* Badge Icon */}
        <div className={`text-5xl mb-2 transition-all duration-300 ${
          isLocked ? 'opacity-40 grayscale' : isHovered ? 'scale-125' : ''
        }`}>
          {booster.icon}
        </div>

        {/* XP Reward */}
        <div className={`text-xs font-bold transition-all ${
          isLocked ? 'text-[#FFD700]/20' : 'text-[#FFD700]'
        } ${isHovered && !isLocked ? 'scale-110' : ''}`}>
          +{booster.xpReward} XP
        </div>

        {/* Progress indicator (small bar at bottom) */}
        {!isLocked && (
          <div className="absolute bottom-2 left-2 right-2 h-1 bg-black/40 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#FFD700] to-[#FFE135] transition-all duration-500"
              style={{ width: `${Math.min(progressPercent, 100)}%` }}
            />
          </div>
        )}

        {/* Claim button overlay */}
        {isCompleted && !isClaiming && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="text-xs font-semibold text-[#FFD700] bg-[#FFD700]/20 px-3 py-1 rounded-full">
              Click to Claim
            </div>
          </div>
        )}

        {isClaiming && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/80 rounded-2xl">
            <svg className="animate-spin h-6 w-6 text-[#FFD700]" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
          </div>
        )}

        {/* Checkmark for claimed */}
        {booster.claimed && (
          <div className="absolute top-2 left-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>

      {/* Badge Name (below badge) */}
      <div className="mt-2 text-center">
        <div className={`text-xs font-semibold transition-all ${
          isLocked ? 'text-[#FFD700]/30' : 'text-white'
        } ${isHovered && !isLocked ? 'text-[#FFD700]' : ''}`}>
          {booster.name}
        </div>
        {!isLocked && (
          <div className="text-[10px] text-[#FFD700]/50 mt-0.5">
            {booster.progress} / {booster.target}
          </div>
        )}
      </div>
    </div>
  );
}


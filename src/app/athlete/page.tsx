'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { auth, removeToken, videos, gamification as gamificationAPI } from '@/lib/api-client';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';
import AnimatedChallengeCard from '@/components/AnimatedChallengeCard';
import AnimatedBadgeCard from '@/components/AnimatedBadgeCard';
import { Settings, LogOut, X } from 'lucide-react';
import {
  calculateXP,
  calculateLevel,
  getRank,
  generateChallenges,
  generateXPBoosters,
  GamificationStats
} from '@/lib/gamification';

interface User {
  name: string;
  email: string;
  belt_rank?: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
  strengths_text?: string;
  shadows_text?: string;
  improvements_text?: string;
  profile_last_updated?: string;
}

interface Video {
  id: string;
  title: string;
  status: string;
  created_at: string;
  ai_analysis?: any;
  user_fighter_id?: string;
}

interface AthleteStats {
  totalRolls: number;
  wins: number;
  losses: number;
  ties: number;
  avgScore: number;
  totalMistakes: number;
  blunders: number;
  mistakes: number;
  inaccuracies: number;
  totalSubmissions: number;
  perfectRolls: number;
  winStreak: number;
  sweeps: number;
  escapes: number;
  takedowns: number;
  videosToday?: number;
  videosThisWeek?: number;
}

// Animated XP Counter Component
function AnimatedXPDisplay({ current, total }: { current: number; total: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let startTime: number;
    const duration = 1000;
    
    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      const easeOut = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.floor(current * easeOut));
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }, [current]);

  return (
    <span className="text-lg font-bold text-[#FFD700] transition-all group-hover:scale-110 group-hover:text-[#FFE135]">
      {displayValue.toLocaleString()} / {total.toLocaleString()} XP
    </span>
  );
}

// Animated Streak Component
function AnimatedStreak({ streak }: { streak: number }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <span 
      className="flex items-center gap-1.5 cursor-default"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span 
        className={`text-xl transition-all duration-300 ${
          isHovered ? 'scale-125 animate-bounce' : ''
        }`}
        style={{
          filter: isHovered ? 'drop-shadow(0 0 10px rgba(255, 176, 0, 0.8))' : 'none',
          animation: isHovered ? 'flicker 0.5s ease-in-out infinite' : 'none'
        }}
      >
        🔥
      </span>
      <span className="text-white font-bold transition-all group-hover:text-[#FFD700]">
        {streak}
      </span>
      <style jsx>{`
        @keyframes flicker {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.1); }
        }
      `}</style>
    </span>
  );
}

export default function AthletePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [videoList, setVideoList] = useState<Video[]>([]);
  const [stats, setStats] = useState<AthleteStats>({
    totalRolls: 0,
    wins: 0,
    losses: 0,
    ties: 0,
    avgScore: 0,
    totalMistakes: 0,
    blunders: 0,
    mistakes: 0,
    inaccuracies: 0,
    totalSubmissions: 0,
    perfectRolls: 0,
    winStreak: 0,
    sweeps: 0,
    escapes: 0,
    takedowns: 0
  });
  const [gamification, setGamification] = useState<GamificationStats | null>(null);
  const [selectedTab, setSelectedTab] = useState<'challenges' | 'xpBoosters'>('challenges');
  const [animatedXP, setAnimatedXP] = useState(0);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const settingsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  // Close settings menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(event.target as Node)) {
        setShowSettingsMenu(false);
      }
    };

    if (showSettingsMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showSettingsMenu]);

  const handleLogout = () => {
    removeToken();
    router.push('/auth/login');
  };

  const loadData = async () => {
    try {
      const [userData, videosData, gamificationData] = await Promise.all([
        auth.me(),
        videos.list(),
        gamificationAPI.get().catch(() => null) // Fetch gamification from API, fail gracefully
      ]);
      setUser(userData.user);
      setVideoList(videosData.videos);

      // Calculate stats from videos
      const calculatedStats = calculateStats(videosData.videos);
      setStats(calculatedStats);
      
      // Use gamification from API if available, otherwise calculate client-side as fallback
      if (gamificationData) {
        // Calculate challenges from stats
        const challenges = generateChallenges(calculatedStats);
        const claimedChallenges = gamificationData.claimed_challenges || [];
        
        // Mark challenges as claimed
        challenges.forEach(challenge => {
          if (claimedChallenges.includes(challenge.id)) {
            challenge.claimed = true;
          }
        });

        // Generate XP Boosters (unified medals + titles)
        const xpBoosters = generateXPBoosters({
          ...calculatedStats,
          weeklyStreak: gamificationData.weekly_streak || 0
        });
        
        // Mark claimed boosters (from API)
        const claimedBoosters = gamificationData.claimed_challenges || [];
        xpBoosters.forEach(booster => {
          if (claimedBoosters.includes(booster.id)) {
            booster.claimed = true;
          }
        });

        // Transform API response to match GamificationStats interface
        const apiGamification: GamificationStats = {
          level: gamificationData.level,
          belt: gamificationData.belt,
          xp: gamificationData.xp || 0, // XP in current level
          xpToNextLevel: gamificationData.xpToNextLevel || 0, // XP remaining to next level
          xpPerLevel: gamificationData.xpPerLevel || 500, // Total XP per level
          totalXP: gamificationData.total_xp || 0,
          rank: gamificationData.rank || `${gamificationData.belt} Belt`,
          rankIcon: gamificationData.rankIcon || '⚪',
          consistencyStreak: gamificationData.weekly_streak || 0,
          bestConsistencyStreak: gamificationData.best_weekly_streak || 0,
          challenges: challenges,
          xpBoosters: xpBoosters
        };
        setGamification(apiGamification);
      } else {
        // Fallback: calculate client-side if API fails
        const gamificationStats = calculateGamification(calculatedStats, videosData.videos);
        setGamification(gamificationStats);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (videoList: Video[]): AthleteStats => {
    // Filter to completed videos where user selected a fighter
    const analyzedVideos = videoList.filter(
      v => v.status === 'completed' && v.user_fighter_id && v.ai_analysis
    );

    if (analyzedVideos.length === 0) {
      return {
        totalRolls: 0,
        wins: 0,
        losses: 0,
        ties: 0,
        avgScore: 0,
        totalMistakes: 0,
        blunders: 0,
        mistakes: 0,
        inaccuracies: 0,
        totalSubmissions: 0,
        perfectRolls: 0,
        winStreak: 0,
        sweeps: 0,
        escapes: 0,
        takedowns: 0,
        videosToday: 0,
        videosThisWeek: 0
      };
    }

    let totalScore = 0;
    let totalBlunders = 0;
    let totalMistakes = 0;
    let totalInaccuracies = 0;
    let wins = 0;
    let losses = 0;
    let ties = 0;
    let totalSubmissions = 0;
    let perfectRolls = 0;
    let currentWinStreak = 0;
    let maxWinStreak = 0;
    let totalSweeps = 0;
    let totalEscapes = 0;
    let totalTakedowns = 0;

    analyzedVideos.forEach((video, videoIndex) => {
      const events = Array.isArray(video.ai_analysis)
        ? video.ai_analysis
        : video.ai_analysis.events || [];

      const userFighterId = video.user_fighter_id!;

      // Get all fighter IDs in this video
      const fighterIds = new Set<string>();
      events.forEach((event: any) => {
        if (event.perspectives) {
          Object.keys(event.perspectives).forEach(fid => fighterIds.add(fid));
        }
      });

      // Get final scores from match_summary (preferred) or fallback to last event
      let finalScores: { [key: string]: number } = {};
      
      // Try to get match_summary.final_scores (most accurate)
      if (!Array.isArray(video.ai_analysis) && video.ai_analysis?.match_summary?.final_scores) {
        finalScores = video.ai_analysis.match_summary.final_scores;
      } else {
        // Fallback: Get final score from the last event
        fighterIds.forEach(fid => {
          finalScores[fid] = 0;
        });

        if (events.length > 0) {
          const lastEvent = events[events.length - 1];
          if (lastEvent.perspectives) {
            Object.keys(lastEvent.perspectives).forEach(fid => {
              const perspective = lastEvent.perspectives[fid];
              if (perspective.points !== undefined) {
                finalScores[fid] = perspective.points;
              }
            });
          }
        }
      }

      // Determine win/loss/tie for this video
      const userScore = finalScores[userFighterId] || 0;
      const opponentFighterId = Array.from(fighterIds).find(fid => fid !== userFighterId);
      const opponentScore = opponentFighterId ? (finalScores[opponentFighterId] || 0) : 0;

      const result = userScore > opponentScore ? 'WIN' : userScore < opponentScore ? 'LOSS' : 'TIE';

      if (userScore > opponentScore) {
        wins++;
        currentWinStreak++;
        maxWinStreak = Math.max(maxWinStreak, currentWinStreak);
      } else if (userScore < opponentScore) {
        losses++;
        currentWinStreak = 0;
      } else {
        ties++;
        currentWinStreak = 0;
      }
      
      // Count submissions for this video
      const userStats = !Array.isArray(video.ai_analysis) && video.ai_analysis?.fighter_stats?.[userFighterId];
      if (userStats) {
        const videoSubmissions = userStats.submissions || 0;
        totalSubmissions += videoSubmissions;
      }
      
      // Check for perfect roll (no mistakes in this video)
      const videoMistakes = (userStats?.blunders || 0) + (userStats?.mistakes || 0) + (userStats?.inaccuracies || 0);
      if (videoMistakes === 0) {
        perfectRolls++;
      }
      
      // Count sweeps, escapes, takedowns from events
      let videoSweeps = 0;
      let videoEscapes = 0;
      let videoTakedowns = 0;
      
      events.forEach((event: any) => {
        if (event.type === 'SWEEP' && event.attacker === userFighterId) {
          totalSweeps++;
          videoSweeps++;
        }
        if (event.type === 'ESCAPE' && event.attacker === userFighterId) {
          totalEscapes++;
          videoEscapes++;
        }
        if (event.type === 'TAKEDOWN' && event.attacker === userFighterId) {
          totalTakedowns++;
          videoTakedowns++;
        }
      });

      // Add user's final score to total for average calculation
      totalScore += userScore;

      // Calculate mistakes for this video
      events.forEach((event: any) => {
        if (event.perspectives && event.perspectives[userFighterId]) {
          const perspective = event.perspectives[userFighterId];

          // Count mistakes
          if (perspective.quality === 'blunder') totalBlunders++;
          if (perspective.quality === 'mistake') totalMistakes++;
          if (perspective.quality === 'inaccuracy') totalInaccuracies++;
        }
      });
    });

    // Calculate average score across all analyzed rolls
    const avgScore = analyzedVideos.length > 0
      ? Math.round(totalScore / analyzedVideos.length)
      : 0;

    // Calculate videos today and this week
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekStart = new Date(todayStart);
    const dayOfWeek = weekStart.getDay();
    const diff = weekStart.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Monday
    weekStart.setDate(diff);
    weekStart.setHours(0, 0, 0, 0);

    const videosToday = analyzedVideos.filter(video => {
      const videoDate = new Date(video.created_at);
      return videoDate >= todayStart;
    }).length;

    const videosThisWeek = analyzedVideos.filter(video => {
      const videoDate = new Date(video.created_at);
      return videoDate >= weekStart;
    }).length;

    const stats = {
      totalRolls: analyzedVideos.length,
      wins,
      losses,
      ties,
      avgScore,
      totalMistakes: totalBlunders + totalMistakes + totalInaccuracies,
      blunders: totalBlunders,
      mistakes: totalMistakes,
      inaccuracies: totalInaccuracies,
      totalSubmissions,
      perfectRolls,
      winStreak: maxWinStreak,
      sweeps: totalSweeps,
      escapes: totalEscapes,
      takedowns: totalTakedowns,
      videosToday,
      videosThisWeek
    };
    
    return stats;
  };

  const calculateGamification = (stats: AthleteStats, videoList: Video[]): GamificationStats => {
    // Calculate XP
    const xp = calculateXP({
      wins: stats.wins,
      losses: stats.losses,
      ties: stats.ties,
      totalRolls: stats.totalRolls,
      totalSubmissions: stats.totalSubmissions,
      perfectRolls: stats.perfectRolls,
      sweeps: stats.sweeps,
      escapes: stats.escapes,
      takedowns: stats.takedowns
    });
    
    // Calculate level and belt
    const { level, xpInLevel, xpToNext, belt, beltIcon } = calculateLevel(xp);
    
    // Get rank (belt-based)
    const rankInfo = getRank(level, belt);
    
    // Generate growth-focused challenges and XP boosters
    const challenges = generateChallenges(stats);
    const xpBoosters = generateXPBoosters(stats);
    
    // Streak comes from database (requires 3 videos/week)
    // Don't calculate client-side - use 0 as fallback
    const consistencyStreak = 0;
    
    return {
      level,
      belt,
      xp: xpInLevel,
      xpToNextLevel: xpToNext,
      totalXP: xp,
      rank: rankInfo.name,
      rankIcon: rankInfo.icon,
      challenges,
      xpBoosters,
      consistencyStreak: consistencyStreak,
      bestConsistencyStreak: consistencyStreak
    };
  };


  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-[#FFD700] flex overflow-hidden">
      {/* Left Sidebar Navigation - Fixed component */}
      <Sidebar user={user} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto pt-16 lg:pt-0 pb-16 lg:pb-0">
        <main className="w-full px-4 sm:px-8 pt-6 pb-6 sm:pb-12 md:pt-16 md:pb-16">
          <div className="max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-8 relative">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">
                    Athlete Profile
                  </h1>
                  <p className="text-[#FFD700]/70 text-lg">
                    Track your progress and skill development
                  </p>
                  {stats.totalRolls > 0 && (
                    <div className="mt-2 text-sm text-[#FFD700]/50">
                      Analyzing {stats.totalRolls} roll{stats.totalRolls !== 1 ? 's' : ''} where you selected your fighter
                    </div>
                  )}
                </div>
                {/* Settings Button - Mobile Only */}
                <div className="lg:hidden relative" ref={settingsMenuRef}>
                  <button
                    onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                    className="p-2 text-white/60 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <Settings className="w-6 h-6" />
                  </button>
                  {/* Settings Dropdown */}
                  {showSettingsMenu && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-black/95 backdrop-blur-lg border border-white/10 rounded-lg shadow-xl z-50">
                      <div className="p-2">
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/20 transition-colors"
                        >
                          <LogOut className="w-5 h-5" />
                          <span className="font-medium">Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* PROGRESSION SYSTEM */}
            {gamification && (
              <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 mb-6 shadow-lg">
                <h2 className="text-2xl font-bold text-white mb-6">
                  Progression
                </h2>
                <div className="space-y-4">
                  {/* Rank Display (COD Style) - Belt + Level on one line */}
                  <div className="bg-black/60 border border-[#FFD700]/20 rounded-lg p-6">
                    <div className="flex items-center gap-4">
                      <div className="text-6xl">{gamification.rankIcon}</div>
                      <div className="flex-1">
                        <div className="text-2xl font-bold text-white mb-1">
                          {gamification.belt} Belt Level {gamification.level}
                        </div>
                        <div className="text-sm text-[#FFD700]/70">
                          {gamification.totalXP.toLocaleString()} Total XP
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* XP Progress to Next Level (COD Style) - Animated */}
                  <div className="bg-black/60 border border-[#FFD700]/20 rounded-lg p-6 relative overflow-hidden group hover:border-[#FFD700]/40 transition-all duration-300">
                    {/* Animated background glow */}
                    <div className="absolute inset-0 bg-gradient-to-r from-[#FFD700]/5 via-[#FFD700]/10 to-[#FFD700]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500 animate-pulse" />
                    
                    <div className="relative z-10">
                      <div className="flex justify-between items-center mb-3">
                        <span className="text-base font-semibold text-white group-hover:text-[#FFD700] transition-colors">
                          XP to Level {gamification.level + 1}
                        </span>
                        <AnimatedXPDisplay 
                          current={gamification.xp} 
                          total={gamification.xpPerLevel || 500} 
                        />
                      </div>
                      <div className="w-full h-4 bg-black/80 border border-[#FFD700]/20 rounded-full overflow-hidden relative group-hover:border-[#FFD700]/40 transition-all">
                        {/* Animated shimmer background */}
                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#FFD700]/20 to-transparent animate-shimmer-x" />
                        
                        {/* Progress bar with animated gradient */}
                        <div
                          className="h-full bg-gradient-to-r from-[#FFD700] via-[#FFE135] to-[#FFD700] transition-all duration-1000 ease-out rounded-full relative overflow-hidden"
                          style={{
                            width: `${Math.min(100, Math.max(0, (gamification.xp / (gamification.xpPerLevel || 500)) * 100))}%`,
                            backgroundSize: '200% 100%',
                            boxShadow: '0 0 15px rgba(255, 176, 0, 0.5), inset 0 0 10px rgba(255, 192, 64, 0.3)'
                          }}
                        >
                          {/* Shine effect */}
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shine-x" />
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between text-sm">
                        <div className="text-[#FFD700]/70 font-semibold">
                          {gamification.consistencyStreak > 0 && (
                            <AnimatedStreak streak={gamification.consistencyStreak} />
                          )}
                        </div>
                        <div className="text-[#FFD700]/50 font-medium">
                          {gamification.xpToNextLevel.toLocaleString()} XP remaining
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ACHIEVEMENTS */}
            {gamification && (
              <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 mb-6 shadow-lg">
                <div className="mb-6">
                  <h2 className="text-2xl font-bold text-white mb-6">
                    Achievements
                  </h2>
                  
                  {/* Navigation Tabs */}
                  <div className="grid grid-cols-2 gap-3 mb-6">
                    {(['challenges', 'xpBoosters'] as const).map(tab => {
                      const isActive = selectedTab === tab;
                      const counts = {
                        challenges: gamification.challenges.filter(c => c.completed).length + '/' + gamification.challenges.length,
                        xpBoosters: gamification.xpBoosters.filter(b => b.completed).length + '/' + gamification.xpBoosters.length,
                      };
                      
                      return (
                        <button
                          key={tab}
                          onClick={() => setSelectedTab(tab)}
                          className={`px-4 py-3 text-sm font-medium transition-all capitalize rounded-lg ${
                            isActive
                              ? 'border border-[#FFD700] bg-[#FFD700]/10 text-[#FFD700]'
                              : 'border border-[#FFD700]/20 bg-black/60 text-[#FFD700]/60 hover:border-[#FFD700]/40 hover:text-[#FFD700]/80'
                          }`}
                        >
                          <div className="font-semibold mb-1">{tab === 'xpBoosters' ? 'XP Boosters' : 'Challenges'}</div>
                          <div className={`text-xs ${isActive ? 'text-[#FFD700]/70' : 'text-[#FFD700]/40'}`}>
                            {counts[tab]}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
                
                {/* CHALLENGES TAB */}
                {selectedTab === 'challenges' && (
                  <div className="space-y-3">
                    {gamification.challenges.map(challenge => (
                      <AnimatedChallengeCard
                        key={challenge.id}
                        challenge={challenge}
                        onClaim={async () => {
                          try {
                            const result = await gamificationAPI.claimChallenge(challenge.id);
                            loadData();
                            return result;
                          } catch (error: any) {
                            console.error('Failed to claim challenge:', error);
                            alert(error.message || 'Failed to claim challenge');
                            throw error;
                          }
                        }}
                      />
                    ))}
                  </div>
                )}
                
                {/* XP BOOSTERS TAB */}
                {selectedTab === 'xpBoosters' && (
                  <div>
                    {gamification.xpBoosters && gamification.xpBoosters.length > 0 ? (
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
                        {gamification.xpBoosters.map(booster => (
                          <AnimatedBadgeCard
                            key={booster.id}
                            booster={booster}
                            onClaim={async () => {
                              try {
                                const result = await gamificationAPI.claimChallenge(booster.id);
                                loadData();
                                return result;
                              } catch (error: any) {
                                console.error('Failed to claim booster:', error);
                                alert(error.message || 'Failed to claim XP booster');
                                throw error;
                              }
                            }}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-[#FFD700]/50">
                        No XP boosters available yet
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Statistics */}
            <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 mb-6 shadow-lg">
              <h2 className="text-2xl font-bold text-white mb-6">
                Statistics
              </h2>
              {stats.totalRolls === 0 ? (
                <div className="text-center py-12">
                  <div className="text-[#FFD700]/70 mb-2">No matches recorded</div>
                  <div className="text-sm text-[#FFD700]/50">Upload videos and select which fighter you are</div>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-center gap-8 mb-6">
                    <div className="text-center bg-black/60 border border-[#FFD700]/20 rounded-lg p-6">
                      <div className="text-5xl font-bold text-white mb-2">
                        {stats.wins}
                      </div>
                      <div className="text-xs text-[#FFD700]/70 uppercase tracking-wider">Wins</div>
                    </div>
                    <div className="text-3xl text-[#FFD700]/30">-</div>
                    <div className="text-center bg-black/60 border border-[#FFD700]/20 rounded-lg p-6">
                      <div className="text-5xl font-bold text-white mb-2">
                        {stats.losses}
                      </div>
                      <div className="text-xs text-[#FFD700]/70 uppercase tracking-wider">Losses</div>
                    </div>
                    {stats.ties > 0 && (
                      <>
                        <div className="text-3xl text-[#FFD700]/30">-</div>
                        <div className="text-center bg-black/60 border border-[#FFD700]/20 rounded-lg p-6">
                          <div className="text-5xl font-bold text-white mb-2">
                            {stats.ties}
                          </div>
                          <div className="text-xs text-[#FFD700]/70 uppercase tracking-wider">Ties</div>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
                    <div className="bg-black/60 border border-[#FFD700]/20 rounded-lg p-4">
                      <div className="text-2xl font-bold text-white mb-1">{stats.avgScore}</div>
                      <div className="text-xs text-[#FFD700]/70 uppercase tracking-wider">Avg Score</div>
                    </div>
                    <div className="bg-black/60 border border-[#FFD700]/20 rounded-lg p-4">
                      <div className="text-2xl font-bold text-white mb-1">{stats.totalMistakes}</div>
                      <div className="text-xs text-[#FFD700]/70 uppercase tracking-wider">Total Errors</div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Combined Position Flow Graph */}
            {stats.totalRolls > 1 && (
              <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 mb-8 shadow-lg">
                <h2 className="text-2xl font-bold text-white mb-2">
                  Position Flow - All Rolls Combined
                </h2>
                <p className="text-sm text-[#FFD700]/70 mb-6">
                  Individual trend lines from each roll - see your position flow patterns
                </p>

                {(() => {
                  // Position hierarchy for Y-axis
                  const POSITION_HIERARCHY: { [key: string]: number } = {
                    mount: 5, back_control: 5,
                    side_control: 25, knee_on_belly: 25, north_south: 25, half_guard: 25, turtle: 25,
                    closed_guard: 50, open_guard: 50, butterfly_guard: 50, de_la_riva: 50, spider_guard: 50, standing: 50, scramble: 50, takedown_attempt: 50,
                    side_control_bottom: 75, half_guard_bottom: 75, turtle_bottom: 75, knee_on_belly_bottom: 75, north_south_bottom: 75,
                    being_mounted: 95, back_taken: 95,
                  };

                  const POSITION_INVERSION: { [key: string]: string } = {
                    'mount': 'being_mounted', 'back_control': 'back_taken',
                    'side_control': 'side_control_bottom', 'knee_on_belly': 'knee_on_belly_bottom',
                    'north_south': 'north_south_bottom', 'half_guard': 'half_guard_bottom', 'turtle': 'turtle_bottom',
                    'closed_guard': 'closed_guard', 'open_guard': 'open_guard', 'butterfly_guard': 'butterfly_guard',
                    'de_la_riva': 'de_la_riva', 'spider_guard': 'spider_guard', 'standing': 'standing',
                    'scramble': 'scramble', 'takedown_attempt': 'takedown_attempt',
                    'side_control_bottom': 'side_control', 'half_guard_bottom': 'half_guard',
                    'turtle_bottom': 'turtle', 'knee_on_belly_bottom': 'knee_on_belly',
                    'north_south_bottom': 'north_south', 'being_mounted': 'mount', 'back_taken': 'back_control',
                  };

                  const HIERARCHY_COLORS: { [key: number]: string } = {
                    5: '#00ff88', 25: '#FFD700', 50: '#ffffff', 75: '#ff6b6b', 95: '#ff0000',
                  };

                  // Collect all rolls with position timelines
                  const completedVideos = videoList
                    .filter(v => v.status === 'completed' && v.user_fighter_id && v.ai_analysis)
                    .map(video => {
                      const analysis = typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis)
                        ? video.ai_analysis : null;
                      return { video, analysis };
                    })
                    .filter(({ analysis }) => analysis?.position_timeline?.fighter_timelines);

                  if (completedVideos.length < 2) return null;

                  // Generate individual trend lines for each roll
                  const rollTrendLines = completedVideos.map(({ video, analysis }, rollIndex) => {
                    const timeline = analysis.position_timeline;
                    const fighterIds = Object.keys(timeline.fighter_timelines);
                    const baseFighterId = fighterIds[0];
                    const baseTimeline = timeline.fighter_timelines[baseFighterId];

                    // Invert if needed
                    const isInverted = video.user_fighter_id !== baseFighterId;
                    const segments = isInverted
                      ? baseTimeline.map((seg: any) => ({
                          ...seg,
                          position: POSITION_INVERSION[seg.position] || seg.position
                        }))
                      : baseTimeline;

                    const duration = timeline.duration_seconds;

                    // Create smooth trend line using the same logic as PositionTimeline
                    const numPoints = 150;
                    const points = [];
                    
                    for (let i = 0; i < numPoints; i++) {
                      const time = (i / (numPoints - 1)) * duration;
                      const segment = segments.find((seg: any) => time >= seg.start && time <= seg.end);
                      if (segment) {
                        const y = POSITION_HIERARCHY[segment.position] || 50;
                        const x = (i / (numPoints - 1)) * 100; // Percentage of roll
                        points.push({ x, y });
                      }
                    }
                    
                    if (points.length < 2) return null;
                    
                    // Apply smoothing
                    const smoothedPoints = [];
                    const windowSize = 8;
                    
                    for (let i = 0; i < points.length; i++) {
                      const start = Math.max(0, i - windowSize);
                      const end = Math.min(points.length - 1, i + windowSize);
                      const window = points.slice(start, end + 1);
                      
                      let weightedSumX = 0;
                      let weightedSumY = 0;
                      let totalWeight = 0;
                      
                      window.forEach((point, idx) => {
                        const distanceFromCenter = Math.abs(idx - Math.floor(window.length / 2));
                        const weight = Math.max(0.1, 1 - (distanceFromCenter / window.length));
                        weightedSumX += point.x * weight;
                        weightedSumY += point.y * weight;
                        totalWeight += weight;
                      });
                      
                      smoothedPoints.push({ 
                        x: weightedSumX / totalWeight, 
                        y: weightedSumY / totalWeight 
                      });
                    }

                    // Generate line segments with continuous coloring
                    const lineSegments = [];
                    for (let i = 1; i < smoothedPoints.length; i++) {
                      const current = smoothedPoints[i];
                      const prev = smoothedPoints[i - 1];
                      
                      // Calculate color based on position hierarchy
                      const avgY = (current.y + prev.y) / 2;
                      const normalizedY = Math.max(0, Math.min(1, (avgY - 5) / 90));
                      
                      const red = Math.round(255 * normalizedY);
                      const green = Math.round(255 * (1 - normalizedY));
                      const blue = Math.round(100 * (1 - Math.abs(normalizedY - 0.5) * 2));
                      
                      const color = `rgba(${red}, ${green}, ${blue}, 0.6)`;
                      
                      lineSegments.push({
                        x1: prev.x,
                        y1: prev.y,
                        x2: current.x,
                        y2: current.y,
                        color
                      });
                    }

                    // Collect submissions for this roll
                    const submissions = timeline.submissions || [];
                    const userSubmissions = submissions.filter((sub: any) => sub.fighter === video.user_fighter_id);
                    const opponentSubmissions = submissions.filter((sub: any) => sub.fighter !== video.user_fighter_id);

                    return {
                      video,
                      lineSegments,
                      rollIndex,
                      userSubmissions: userSubmissions.map((sub: any) => ({
                        timestamp: sub.timestamp,
                        type: sub.type,
                        timePercent: (sub.timestamp / duration) * 100
                      })),
                      opponentSubmissions: opponentSubmissions.map((sub: any) => ({
                        timestamp: sub.timestamp,
                        type: sub.type,
                        timePercent: (sub.timestamp / duration) * 100
                      }))
                    };
                  }).filter(Boolean);

                  return (
                    <div className="relative w-full bg-black/60 border border-[#FFD700]/20 rounded-lg p-4" style={{ height: '300px' }}>
                      {/* Y-axis labels */}
                      <div className="absolute left-0 top-0 bottom-0 w-16 flex flex-col justify-between py-2 text-xs font-display">
                        <div className="text-[#00ff88] text-center">DOM</div>
                        <div className="text-[#FFD700] text-center">ADV</div>
                        <div className="text-white text-center">NEU</div>
                        <div className="text-[#ff6b6b] text-center">DEF</div>
                        <div className="text-[#ff0000] text-center">CRI</div>
                      </div>

                      {/* Graph area */}
                      <div className="absolute left-16 right-0 top-0 bottom-0">
                        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                          {/* Horizontal grid lines */}
                          {[5, 25, 50, 75, 95].map(level => (
                            <line
                              key={level}
                              x1="0"
                              y1={level}
                              x2="100"
                              y2={level}
                              stroke="#FFD700"
                              strokeWidth="0.3"
                              strokeDasharray="1,1"
                              opacity="0.15"
                              vectorEffect="non-scaling-stroke"
                            />
                          ))}

                          {/* Individual trend lines from each roll */}
                          {rollTrendLines.filter((line): line is NonNullable<typeof line> => line !== null).map(({ video, lineSegments, rollIndex, userSubmissions, opponentSubmissions }) => (
                            <g key={video.id}>
                              {/* Invisible hover area for the entire line */}
                              <path
                                d={lineSegments.map((segment, segIndex) => 
                                  segIndex === 0 
                                    ? `M ${segment.x1} ${segment.y1} L ${segment.x2} ${segment.y2}`
                                    : `L ${segment.x2} ${segment.y2}`
                                ).join(' ')}
                                fill="none"
                                stroke="transparent"
                                strokeWidth="10"
                                style={{ cursor: 'pointer' }}
                                vectorEffect="non-scaling-stroke"
                              />
                              
                              {/* Visible trend line */}
                              {lineSegments.map((segment, segIndex) => (
                                <line
                                  key={`${video.id}-${segIndex}`}
                                  x1={segment.x1}
                                  y1={segment.y1}
                                  x2={segment.x2}
                                  y2={segment.y2}
                                  stroke={segment.color}
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  opacity="0.7"
                                  vectorEffect="non-scaling-stroke"
                                />
                              ))}
                              
                            </g>
                          ))}
                        </svg>

                        {/* Submission markers - positioned absolutely to avoid stretching */}
                        {rollTrendLines.filter((line): line is NonNullable<typeof line> => line !== null).map(({ video, userSubmissions, opponentSubmissions }) => (
                          <div key={`markers-${video.id}`} className="absolute inset-0 pointer-events-none">
                            {/* User submissions - green skulls at top */}
                            {userSubmissions.map((sub: any, subIndex: number) => (
                              <div
                                key={`user-sub-${video.id}-${subIndex}`}
                                className="absolute flex items-center justify-center"
                                style={{
                                  left: `${sub.timePercent}%`,
                                  top: '4%',
                                  transform: 'translate(-50%, -50%)',
                                  width: '16px',
                                  height: '16px',
                                  fontSize: '14px',
                                  lineHeight: '1',
                                  color: '#00ff88',
                                  opacity: 0.9
                                }}
                              >
                                💀
                              </div>
                            ))}
                            {/* Opponent submissions - red skulls at bottom */}
                            {opponentSubmissions.map((sub: any, subIndex: number) => (
                              <div
                                key={`opp-sub-${video.id}-${subIndex}`}
                                className="absolute flex items-center justify-center"
                                style={{
                                  left: `${sub.timePercent}%`,
                                  top: '96%',
                                  transform: 'translate(-50%, -50%)',
                                  width: '16px',
                                  height: '16px',
                                  fontSize: '14px',
                                  lineHeight: '1',
                                  color: '#ff6b6b',
                                  opacity: 0.9
                                }}
                              >
                                💀
                              </div>
                            ))}
                          </div>
                        ))}

                        {/* X-axis time markers */}
                        <div className="absolute bottom-0 left-0 right-0 flex justify-between text-xs text-[#FFD700]/60 font-display mt-2">
                          <span>0%</span>
                          <span>25%</span>
                          <span>50%</span>
                          <span>75%</span>
                          <span>100%</span>
                        </div>
                      </div>

                      <div className="absolute bottom-2 right-4 text-xs text-[#FFD700]/50 font-display">
                        Averaged from {completedVideos.length} rolls
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* All Rolls Timeline */}
            {stats.totalRolls > 0 && (
              <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 mb-8 shadow-lg">
                <h2 className="text-2xl font-bold text-white mb-6">
                  All Rolls Timeline
                </h2>

                <div className="space-y-4">
                  {videoList
                    .filter(v => v.status === 'completed' && v.user_fighter_id && v.ai_analysis)
                    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
                    .map((video, index) => {
                      const analysis = typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) 
                        ? video.ai_analysis 
                        : null;
                      
                      if (!analysis) return null;
                      
                      // Get final scores
                      const finalScores = analysis.match_summary?.final_scores || {};
                      const userFighterId = video.user_fighter_id!;
                      const userScore = finalScores[userFighterId] || 0;
                      const opponentId = Object.keys(finalScores).find(id => id !== userFighterId);
                      const opponentScore = opponentId ? (finalScores[opponentId] || 0) : 0;
                      
                      // Determine result
                      let result = '';
                      let resultColor = '';
                      if (userScore > opponentScore) {
                        result = 'W';
                        resultColor = 'text-green-400';
                      } else if (userScore < opponentScore) {
                        result = 'L';
                        resultColor = 'text-red-400';
                      } else {
                        result = 'D';
                        resultColor = 'text-yellow-400';
                      }
                      
                      // Get key stats
                      const userStats = analysis.fighter_stats?.[userFighterId] || {};
                      const totalMistakes = (userStats.blunders || 0) + (userStats.mistakes || 0) + (userStats.inaccuracies || 0);
                      
                      return (
                        <div 
                          key={video.id} 
                          className="border border-[#FFD700]/20 bg-black/60 rounded-lg p-4 hover:border-[#FFD700]/40 hover:bg-black/80 transition-all cursor-pointer"
                          onClick={() => router.push(`/videos/${video.id}`)}
                        >
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full border border-[#FFD700]/40 flex items-center justify-center font-bold text-sm ${resultColor}`}>
                                {result}
                              </div>
                              <div>
                                <div className="text-base font-semibold text-white">
                                  {video.title}
                                </div>
                                <div className="text-xs text-[#FFD700]/60">
                                  {new Date(video.created_at).toLocaleDateString()}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-4 text-center">
                            <div className={`border p-2 ${userScore > opponentScore ? 'border-green-500/30 bg-green-900/10' : userScore < opponentScore ? 'border-red-500/30 bg-red-900/10' : 'border-yellow-500/30 bg-yellow-900/10'}`}>
                              <div className={`text-lg font-bold ${userScore > opponentScore ? 'text-green-400' : userScore < opponentScore ? 'text-red-400' : 'text-yellow-400'}`}>
                                {userScore} - {opponentScore}
                              </div>
                              <div className={`text-xs ${userScore > opponentScore ? 'text-green-400/70' : userScore < opponentScore ? 'text-red-400/70' : 'text-yellow-400/70'}`}>FINAL SCORE</div>
                            </div>
                            <div className="border border-red-500/30 p-2">
                              <div className="text-lg font-bold text-red-400">{totalMistakes}</div>
                              <div className="text-xs text-red-400/70">MISTAKES</div>
                            </div>
                            <div className="border border-green-500/30 p-2">
                              <div className="text-lg font-bold text-green-400">{userStats.submissions || 0}</div>
                              <div className="text-xs text-green-400/70">SUBMISSIONS</div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}


            {/* Strengths & Shadows */}
            <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl p-6 shadow-lg">
              <h2 className="text-2xl font-bold text-white mb-6">
                Strengths & Shadows
              </h2>

              {!user?.strengths_text && !user?.shadows_text ? (
                <div className="text-center py-8 px-4">
                  <div className="text-[#FFD700] font-display text-lg mb-4">
                    🤖 AI PROFILE GENERATING...
                  </div>
                  <div className="text-[#FFD700]/70 font-display text-sm mb-4 max-w-md mx-auto">
                    Your personalized strengths and shadows will appear here once you've selected which fighter you are in your analyzed videos.
                  </div>
                  <div className="border border-[#FFD700]/20 bg-[#FFD700]/5 rounded-lg p-4 max-w-lg mx-auto">
                    <div className="text-xs font-medium text-[#FFD700] mb-2">
                      📝 To generate your profile:
                    </div>
                    <ol className="text-left text-[#FFD700]/70 text-xs space-y-2">
                      <li>1. Go to Rolls and open any analyzed video</li>
                      <li>2. Click on the fighter card that represents YOU</li>
                      <li>3. Your profile will update automatically</li>
                    </ol>
                  </div>
                  <div className="mt-4 text-[#FFD700]/50 text-xs">
                    💡 More videos = better insights (3+ videos recommended)
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Strengths & Shadows Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Strengths */}
                    <div className="border border-green-500/30 bg-green-900/10 rounded-lg p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <h3 className="text-lg font-semibold text-green-400">Your Strengths</h3>
                      </div>
                      <div className="text-green-400 text-sm leading-relaxed whitespace-pre-line">
                        {user?.strengths_text || 'Analyzing...'}
                      </div>
                    </div>

                    {/* Shadows (Weaknesses) */}
                    <div className="border border-red-500/30 bg-red-900/10 rounded-lg p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <h3 className="text-lg font-semibold text-red-400">Your Shadows</h3>
                      </div>
                      <div className="text-red-400 text-sm leading-relaxed whitespace-pre-line">
                        {user?.shadows_text || 'Analyzing...'}
                      </div>
                    </div>
                  </div>

                  {/* Improvements Section */}
                  {user?.improvements_text && (
                    <div className="border border-[#FFD700]/30 bg-[#FFD700]/5 rounded-lg p-6">
                      <div className="flex items-center gap-2 mb-4">
                        <h3 className="text-lg font-semibold text-[#FFD700]">What to Work On</h3>
                      </div>
                      <div className="text-[#FFD700] text-sm leading-relaxed whitespace-pre-line">
                        {user.improvements_text}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {user?.profile_last_updated && (
                <div className="mt-4 text-center text-[#FFD700]/50 text-xs">
                  Last updated: {new Date(user.profile_last_updated).toLocaleDateString()}
                </div>
              )}
            </div>
          </div>
        </main>
        </div>
      </div>
      
      {/* Global animations */}
      <style jsx global>{`
        @keyframes shimmer-x {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        @keyframes shine-x {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        .animate-shimmer-x {
          animation: shimmer-x 3s ease-in-out infinite;
        }
        
        .animate-shine-x {
          animation: shine-x 2s ease-in-out infinite;
        }
      `}</style>
      <BottomNav />
    </div>
  );
}


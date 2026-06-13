// Growth-Focused Gamification System - Inclusive & Skill Development Oriented

export interface Challenge {
  id: string;
  name: string;
  description: string;
  type: 'daily' | 'weekly' | 'lifetime';
  progress: number;
  target: number;
  xpReward: number;
  completed: boolean;
  claimed?: boolean; // Whether XP has been claimed
}

export interface XPBooster {
  id: string;
  name: string;
  description: string;
  icon: string;
  xpReward: number;
  progress: number;
  target: number;
  completed: boolean;
  claimed?: boolean;
  category: 'upload' | 'technique' | 'consistency' | 'quality' | 'milestone';
  rarity?: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface GamificationStats {
  level: number;
  belt: string;
  xp: number; // XP in current level
  xpToNextLevel: number; // XP remaining to next level
  xpPerLevel?: number; // Total XP per level (for display)
  totalXP: number;
  rank: string;
  rankIcon: string;
  challenges: Challenge[];
  xpBoosters: XPBooster[];
  consistencyStreak: number;
  bestConsistencyStreak: number;
}

// XP Values - Focus on participation and learning
const XP_PER_ROLL = 100;           // Every roll analyzed = learning
const XP_PER_UPLOAD = 50;          // Base XP for uploading a video
const XP_PER_PROCESSING = 100;     // Base XP when video processing completes
const XP_PER_SUBMISSION = 150;     // Technique execution
const XP_PER_SWEEP = 80;           // Position improvement
const XP_PER_ESCAPE = 70;          // Defense skill
const XP_PER_TAKEDOWN = 90;        // Offense skill
const XP_PER_CONSISTENT_WEEK = 200; // Consistency bonus
const XP_PER_IMPROVEMENT = 50;     // Reducing mistakes over time

// Belt-Based Level System (BJJ Progression)
const BELT_LEVELS = [
  { belt: 'White', minXP: 0, maxXP: 5000, icon: '⚪' },
  { belt: 'Blue', minXP: 5000, maxXP: 15000, icon: '🔵' },
  { belt: 'Purple', minXP: 15000, maxXP: 30000, icon: '🟣' },
  { belt: 'Brown', minXP: 30000, maxXP: 50000, icon: '🟤' },
  { belt: 'Black', minXP: 50000, maxXP: 100000, icon: '⚫' },
  { belt: 'Coral', minXP: 100000, maxXP: Infinity, icon: '🔴' },
];

export function calculateXP(stats: {
  wins: number;
  losses: number;
  ties: number;
  totalRolls: number;
  totalSubmissions: number;
  perfectRolls: number;
  sweeps: number;
  escapes: number;
  takedowns: number;
}): number {
  let xp = 0;
  
  // Base XP for every roll (learning is valuable regardless of outcome)
  xp += stats.totalRolls * XP_PER_ROLL;
  
  // Technique execution XP
  xp += stats.totalSubmissions * XP_PER_SUBMISSION;
  xp += stats.sweeps * XP_PER_SWEEP;
  xp += stats.escapes * XP_PER_ESCAPE;
  xp += stats.takedowns * XP_PER_TAKEDOWN;
  
  // Quality bonus (perfect rolls show skill)
  xp += stats.perfectRolls * 100;
  
  // Participation bonus (every match teaches something)
  xp += (stats.wins + stats.losses + stats.ties) * 50;
  
  return Math.floor(xp);
}

// Calculate XP for a single video upload
export function calculateUploadXP(): number {
  return XP_PER_UPLOAD;
}

// Calculate XP for a single video processing completion
export function calculateProcessingXP(videoAnalysis?: any): number {
  let xp = XP_PER_PROCESSING;
  
  if (!videoAnalysis) return xp;
  
  // Extract techniques from analysis
  const events = Array.isArray(videoAnalysis) 
    ? videoAnalysis 
    : videoAnalysis.events || [];
  
  // Count techniques in this video
  let submissions = 0;
  let sweeps = 0;
  let escapes = 0;
  let takedowns = 0;
  
  events.forEach((event: any) => {
    if (event.type === 'SUBMISSION') submissions++;
    if (event.type === 'SWEEP') sweeps++;
    if (event.type === 'ESCAPE') escapes++;
    if (event.type === 'TAKEDOWN') takedowns++;
  });
  
  // Add technique XP
  xp += submissions * XP_PER_SUBMISSION;
  xp += sweeps * XP_PER_SWEEP;
  xp += escapes * XP_PER_ESCAPE;
  xp += takedowns * XP_PER_TAKEDOWN;
  
  return Math.floor(xp);
}

// Legacy function removed - medals are now XP Boosters
// This function is deprecated and no longer used
export function checkNewMedals(oldStats: any, newStats: any, oldMedals: any[]): any[] {
  return [];
}

export function calculateLevel(totalXP: number): { level: number; xpInLevel: number; xpToNext: number; belt: string; beltIcon: string } {
  // Find current belt
  let currentBelt = BELT_LEVELS[0];
  let nextBelt = BELT_LEVELS[1];
  
  for (let i = 0; i < BELT_LEVELS.length; i++) {
    if (totalXP >= BELT_LEVELS[i].minXP && totalXP < BELT_LEVELS[i].maxXP) {
      currentBelt = BELT_LEVELS[i];
      nextBelt = BELT_LEVELS[i + 1] || BELT_LEVELS[i];
      break;
    }
  }
  
  // Calculate level within belt (1-10)
  const xpInBelt = totalXP - currentBelt.minXP;
  const beltRange = currentBelt.maxXP - currentBelt.minXP;
  const levelInBelt = Math.min(10, Math.floor((xpInBelt / beltRange) * 10) + 1);
  
  // Calculate XP to next level
  const xpForNextLevel = (beltRange / 10) * levelInBelt;
  const xpToNext = Math.max(0, xpForNextLevel - xpInBelt);
  
  return {
    level: levelInBelt,
    xpInLevel: xpInBelt,
    xpToNext: xpToNext,
    belt: currentBelt.belt,
    beltIcon: currentBelt.icon
  };
}

export function calculatePrestige(totalXP: number): number {
  // No prestige system - use belt progression instead
  return 0;
}

export function getRank(level: number, belt: string): { name: string; icon: string } {
  // Use belt system instead of military ranks
  const beltInfo = BELT_LEVELS.find(b => b.belt === belt) || BELT_LEVELS[0];
  
  return {
    name: `${belt} Belt`,
    icon: beltInfo.icon
  };
}

// XP Boosters - Unified achievements that give XP
export function generateXPBoosters(stats: any): XPBooster[] {
  const boosters: XPBooster[] = [
    // Upload Milestones
    { id: 'first_roll', name: 'First Roll', description: 'Analyze your first roll', icon: '🎬', xpReward: 100, progress: Math.min(stats.totalRolls || 0, 1), target: 1, completed: (stats.totalRolls || 0) >= 1, category: 'upload', rarity: 'common' },
    { id: 'beginner', name: 'Beginner', description: 'Analyze 5 rolls', icon: '📚', xpReward: 250, progress: Math.min(stats.totalRolls || 0, 5), target: 5, completed: (stats.totalRolls || 0) >= 5, category: 'upload', rarity: 'common' },
    { id: 'practitioner', name: 'Practitioner', description: 'Analyze 15 rolls', icon: '🔥', xpReward: 500, progress: Math.min(stats.totalRolls || 0, 15), target: 15, completed: (stats.totalRolls || 0) >= 15, category: 'upload', rarity: 'common' },
    { id: 'dedicated', name: 'Dedicated', description: 'Analyze 30 rolls', icon: '💪', xpReward: 1000, progress: Math.min(stats.totalRolls || 0, 30), target: 30, completed: (stats.totalRolls || 0) >= 30, category: 'upload', rarity: 'rare' },
    { id: 'analyst', name: 'Analyst', description: 'Analyze 50 rolls', icon: '📊', xpReward: 2000, progress: Math.min(stats.totalRolls || 0, 50), target: 50, completed: (stats.totalRolls || 0) >= 50, category: 'upload', rarity: 'epic' },
    
    // Technique Achievements
    { id: 'submission_finisher', name: 'Submission Finisher', description: 'Get your first submission', icon: '✨', xpReward: 200, progress: Math.min(stats.totalSubmissions || 0, 1), target: 1, completed: (stats.totalSubmissions || 0) >= 1, category: 'technique', rarity: 'common' },
    { id: 'sweep_specialist', name: 'Sweep Specialist', description: 'Execute 10 sweeps', icon: '🌀', xpReward: 400, progress: Math.min(stats.sweeps || 0, 10), target: 10, completed: (stats.sweeps || 0) >= 10, category: 'technique', rarity: 'rare' },
    { id: 'escape_artist', name: 'Escape Artist', description: 'Escape 10 times', icon: '🏃', xpReward: 400, progress: Math.min(stats.escapes || 0, 10), target: 10, completed: (stats.escapes || 0) >= 10, category: 'technique', rarity: 'rare' },
    { id: 'takedown_master', name: 'Takedown Master', description: 'Execute 10 takedowns', icon: '💥', xpReward: 400, progress: Math.min(stats.takedowns || 0, 10), target: 10, completed: (stats.takedowns || 0) >= 10, category: 'technique', rarity: 'rare' },
    { id: 'technician', name: 'Technician', description: 'Master 25 techniques total', icon: '🎯', xpReward: 800, progress: Math.min((stats.totalSubmissions || 0) + (stats.sweeps || 0) + (stats.escapes || 0) + (stats.takedowns || 0), 25), target: 25, completed: ((stats.totalSubmissions || 0) + (stats.sweeps || 0) + (stats.escapes || 0) + (stats.takedowns || 0)) >= 25, category: 'technique', rarity: 'epic' },
    
    // Quality Achievements
    { id: 'clean_roll', name: 'Clean Roll', description: 'Complete a perfect roll (0 mistakes)', icon: '💎', xpReward: 300, progress: Math.min(stats.perfectRolls || 0, 1), target: 1, completed: (stats.perfectRolls || 0) >= 1, category: 'quality', rarity: 'rare' },
    { id: 'flawless', name: 'Flawless', description: 'Complete 5 perfect rolls', icon: '🌟', xpReward: 1000, progress: Math.min(stats.perfectRolls || 0, 5), target: 5, completed: (stats.perfectRolls || 0) >= 5, category: 'quality', rarity: 'epic' },
    
    // Consistency Achievements
    { id: 'consistent_week', name: 'Consistent Week', description: 'Analyze 3+ rolls this week', icon: '📅', xpReward: 200, progress: Math.min(stats.videosThisWeek || 0, 3), target: 3, completed: (stats.videosThisWeek || 0) >= 3, category: 'consistency', rarity: 'common' },
    { id: 'consistent', name: 'Consistent', description: 'Maintain 4 week streak', icon: '🔥', xpReward: 500, progress: Math.min((stats.weeklyStreak || stats.consistencyStreak || 0), 4), target: 4, completed: (stats.weeklyStreak || stats.consistencyStreak || 0) >= 4, category: 'consistency', rarity: 'rare' },
    
    // Milestone Achievements
    { id: 'master', name: 'Master', description: 'Reach Black Belt level', icon: '⚫', xpReward: 5000, progress: 0, target: 1, completed: false, category: 'milestone', rarity: 'legendary' },
  ];

  // Sort by: completed first, then by progress percentage, then by XP reward
  return boosters.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? -1 : 1;
    const aProgress = (a.progress / a.target) * 100;
    const bProgress = (b.progress / b.target) * 100;
    if (Math.abs(aProgress - bProgress) > 5) return bProgress - aProgress;
    return b.xpReward - a.xpReward;
  });
}

// Growth-Focused Challenges
export function generateChallenges(stats: any): Challenge[] {
  const allChallenges: Challenge[] = [
    {
      id: 'daily_practice',
      name: 'Daily Practice',
      description: 'Analyze 1 roll today',
      type: 'daily',
      progress: stats.videosToday || 0,
      target: 1,
      xpReward: 200,
      completed: (stats.videosToday || 0) >= 1
    },
    {
      id: 'weekly_consistency',
      name: 'Weekly Consistency',
      description: 'Analyze 3+ rolls this week',
      type: 'weekly',
      progress: Math.min(stats.videosThisWeek || 0, 3),
      target: 3,
      xpReward: 500,
      completed: (stats.videosThisWeek || 0) >= 3
    },
    {
      id: 'lifetime_learning',
      name: 'Lifetime Learning',
      description: 'Analyze 50 rolls total',
      type: 'lifetime',
      progress: stats.totalRolls || 0,
      target: 50,
      xpReward: 2000,
      completed: (stats.totalRolls || 0) >= 50
    },
    {
      id: 'technique_collector',
      name: 'Technique Collector',
      description: 'Execute 25 techniques total',
      type: 'lifetime',
      progress: (stats.totalSubmissions || 0) + (stats.sweeps || 0) + (stats.escapes || 0) + (stats.takedowns || 0),
      target: 25,
      xpReward: 1500,
      completed: ((stats.totalSubmissions || 0) + (stats.sweeps || 0) + (stats.escapes || 0) + (stats.takedowns || 0)) >= 25
    },
  ];

  // All challenges are always achievable (show all, don't gray out)
  allChallenges.forEach(challenge => {
    (challenge as any).achievable = true;
  });

  // Sort: achievable first, then by progress percentage
  allChallenges.sort((a, b) => {
    const aAchievable = (a as any).achievable ? 1 : 0;
    const bAchievable = (b as any).achievable ? 1 : 0;
    if (aAchievable !== bAchievable) return bAchievable - aAchievable;
    
    const aProgress = (a.progress / a.target) * 100;
    const bProgress = (b.progress / b.target) * 100;
    return bProgress - aProgress;
  });

  // Return all challenges (achievable ones first, then others)
  return allChallenges;
}

// Legacy functions for backwards compatibility (deprecated - use generateXPBoosters)
export function calculateMedals(stats: any): any[] {
  return [];
}

export function calculateTitles(stats: any, belt: string): any[] {
  return [];
}

// App Colors (matching retro aesthetic)
export const APP_COLORS = {
  primary: '#FFD700',      // Bright Gold
  secondary: '#FFE135',    // Bright Yellow
  rare: '#00BFFF',         // Blue
  epic: '#9D4EDD',         // Purple
  legendary: '#FFD700',    // Bright Gold
  common: '#9CA3AF',       // Gray
  background: '#000000',   // Black
  border: '#FFD700',       // Bright Gold border
  text: '#FFD700',         // Bright Gold text
  textSecondary: '#FFE135', // Bright Yellow secondary
};

export function getRarityColor(rarity: 'common' | 'rare' | 'epic' | 'legendary'): string {
  switch (rarity) {
    case 'common':
      return APP_COLORS.common;
    case 'rare':
      return APP_COLORS.rare;
    case 'epic':
      return APP_COLORS.epic;
    case 'legendary':
      return APP_COLORS.legendary;
    default:
      return APP_COLORS.common;
  }
}

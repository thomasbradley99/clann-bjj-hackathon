// BJJ Symmetrical Position Map - Every position has a mirror
// Top half = Dominant/Advantageous positions
// Bottom half = Defensive/Bad positions
// Horizontal line of symmetry through neutral positions

export interface Position {
  position: string;
  score: number;
  level: 'dominant' | 'advantageous' | 'neutral' | 'defensive' | 'critical';
  positionType: 'top' | 'bottom' | 'standing';
  description: string;
  submissions: string[];
  escapes: string[];
  goodTransitions: string[];
  badTransitions: string[];
  strategy: string;
  mirrorPosition?: string; // Link to opposite perspective
}

export interface SubmissionData {
  name: string;
  difficulty: 'low' | 'medium' | 'high';
  successRate: 'low' | 'medium' | 'high';
  time: 'fast' | 'medium' | 'slow';
  videoUrl?: string;
}

export interface StrategicPath {
  from: string;
  to: string;
  transitionName: string;
  priority: 'low' | 'medium' | 'high';
  type: 'advance' | 'improve' | 'maintain' | 'escape' | 'transition';
}

// Hierarchy levels for Y-axis layout with SYMMETRY
export const hierarchyLevels = {
  dominant: { y: 5 },      // Top of map - best positions
  advantageous: { y: 25 },  // Upper area - good positions
  neutral: { y: 50 },       // MIDDLE LINE - neutral
  defensive: { y: 75 },     // Lower area - bad positions
  critical: { y: 95 },      // Bottom of map - worst positions
};

// Color scheme based on hierarchy level (not just top/bottom)
export const positionTypeColors = {
  top: '#ff0000',      // Red - Playing on top
  bottom: '#0088ff',   // Blue - Playing from bottom
  standing: '#ffffff', // White - Standing/neutral
};

// SYMMETRICAL Position database
export const positionalHierarchy: Position[] = [
  // ═══════════════════════════════════════════════════════
  // DOMINANT LEVEL (Top of Map) - Best Positions
  // ═══════════════════════════════════════════════════════
  {
    position: 'Back Mount (Top)',
    score: 4,
    level: 'dominant',
    positionType: 'top',
    description: 'You have their back with hooks in - highest control position',
    submissions: ['Rear Naked Choke', 'Bow and Arrow', 'Clock Choke', 'Armbar from Back'],
    escapes: [],
    goodTransitions: ['Stay and submit', 'Mount (Top) if they turn'],
    badTransitions: ['Never give this up'],
    strategy: 'Finish the fight - maintain hooks, get the choke. Highest submission rate.',
    mirrorPosition: 'Back Mount (Bottom)'
  },
  {
    position: 'Mount (Top)',
    score: 4,
    level: 'dominant',
    positionType: 'top',
    description: 'You are sitting on their chest - dominant control',
    submissions: ['Armbar', 'Ezekiel', 'Americana', 'Triangle', 'Cross Collar Choke'],
    escapes: [],
    goodTransitions: ['Back Mount (Top)', 'S-Mount', 'Technical Mount'],
    badTransitions: ['Getting swept', 'Letting them recover half guard'],
    strategy: 'Stay heavy, advance to back or submit. Control their hips.',
    mirrorPosition: 'Mount (Bottom)'
  },

  // ═══════════════════════════════════════════════════════
  // ADVANTAGEOUS LEVEL (Upper Map) - Good Positions
  // ═══════════════════════════════════════════════════════
  {
    position: 'Side Control (Top)',
    score: 3,
    level: 'advantageous',
    positionType: 'top',
    description: 'You are perpendicular across their chest - strong control',
    submissions: ['Kimura', 'Americana', 'Arm Triangle', 'Paper Cutter Choke'],
    escapes: [],
    goodTransitions: ['Mount (Top)', 'Knee on Belly (Top)', 'North-South (Top)', 'Back Mount (Top)'],
    badTransitions: ['They recover guard', 'They escape to turtle'],
    strategy: 'Keep chest pressure, advance to mount or back, or submit directly',
    mirrorPosition: 'Side Control (Bottom)'
  },
  {
    position: 'Knee on Belly (Top)',
    score: 2,
    level: 'advantageous',
    positionType: 'top',
    description: 'Your knee is digging into their stomach - mobile pressure',
    submissions: ['Baseball Bat Choke', 'Armbar', 'Collar Chokes'],
    escapes: [],
    goodTransitions: ['Mount (Top)', 'Side Control (Top)', 'Back Mount (Top)'],
    badTransitions: ['They push your knee and recover guard'],
    strategy: 'High pressure, mobile, quick transitions to mount or submissions',
    mirrorPosition: 'Knee on Belly (Bottom)'
  },
  {
    position: 'North-South (Top)',
    score: 3,
    level: 'advantageous',
    positionType: 'top',
    description: 'You are head-to-head on top of them - heavy control',
    submissions: ['North-South Choke', 'Kimura', 'Arm Triangle'],
    escapes: [],
    goodTransitions: ['Mount (Top)', 'Side Control (Top)'],
    badTransitions: ['They bridge and escape'],
    strategy: 'Heavy chest-to-chest pressure, hunt for submissions or spin to mount',
    mirrorPosition: 'North-South (Bottom)'
  },
  {
    position: 'Closed Guard (Top)',
    score: 0,
    level: 'neutral',
    positionType: 'top',
    description: 'You are inside their closed guard - trying to pass',
    submissions: ['Ezekiel from Guard', 'Can-Opener (illegal in gi)'],
    escapes: ['Break guard open', 'Stand and pass'],
    goodTransitions: ['Side Control (Top)', 'Half Guard (Top)', 'Standing'],
    badTransitions: ['Getting swept', 'Getting submitted', 'Staying stuck'],
    strategy: 'Break the guard, stay postured, pass to side control. Avoid submissions.',
    mirrorPosition: 'Closed Guard (Bottom)'
  },
  {
    position: 'Half Guard (Top)',
    score: 2,
    level: 'advantageous',
    positionType: 'top',
    description: 'They have one of your legs trapped - you are passing',
    submissions: ['Darce', 'Anaconda', 'Kimura'],
    escapes: [],
    goodTransitions: ['Side Control (Top)', 'Mount (Top)', 'Back Mount (Top)'],
    badTransitions: ['They recover full guard', 'They sweep you'],
    strategy: 'Flatten them, pass the trapped leg, advance to side control',
    mirrorPosition: 'Half Guard (Bottom)'
  },
  {
    position: 'Turtle (Top)',
    score: 2,
    level: 'advantageous',
    positionType: 'top',
    description: 'They are in turtle, you are attacking - take the back',
    submissions: ['Clock Choke', 'Guillotine', 'Darce', 'Crucifix'],
    escapes: [],
    goodTransitions: ['Back Mount (Top)', 'Side Control (Top)', 'Crucifix'],
    badTransitions: ['They stand up', 'They recover guard'],
    strategy: 'Get hooks in and take the back - high percentage back take position',
    mirrorPosition: 'Turtle (Bottom)'
  },

  // ═══════════════════════════════════════════════════════
  // NEUTRAL LEVEL (Middle Line) - Even Positions
  // ═══════════════════════════════════════════════════════
  {
    position: 'Standing',
    score: 0,
    level: 'neutral',
    positionType: 'standing',
    description: 'Both fighters standing - takedown phase',
    submissions: ['Guillotine (standing)', 'Standing Darce'],
    escapes: ['Break grips', 'Circle away'],
    goodTransitions: ['Takedown to top positions', 'Pull Guard'],
    badTransitions: ['Get taken down', 'Get thrown'],
    strategy: 'Control grips, secure takedown for points and top position',
    mirrorPosition: 'Standing' // Same position for both
  },
  {
    position: 'Closed Guard (Bottom)',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'Your legs are wrapped around them - active bottom position',
    submissions: ['Triangle', 'Armbar', 'Guillotine', 'Kimura', 'Omoplata'],
    escapes: [],
    goodTransitions: ['Sweep to Mount (Top)', 'Sweep to Side Control (Top)', 'Take Back Mount (Top)'],
    badTransitions: ['Get passed to side control', 'Get mounted'],
    strategy: 'Attack with submissions or sweep - never let them pass your guard',
    mirrorPosition: 'Closed Guard (Top)'
  },
  {
    position: 'Butterfly Guard (Bottom)',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'You have butterfly hooks - active sweeping position',
    submissions: ['Guillotine', 'Darce', 'Armbar'],
    escapes: [],
    goodTransitions: ['Sweep to Mount (Top)', 'Sweep to Side Control (Top)', 'X-Guard (Bottom)'],
    badTransitions: ['Get passed', 'Get flattened'],
    strategy: 'Highly mobile, focus on sweeps and back takes',
    mirrorPosition: 'Butterfly Guard (Top)'
  },
  {
    position: 'Butterfly Guard (Top)',
    score: 0,
    level: 'neutral',
    positionType: 'top',
    description: 'They have butterfly hooks on you - defend and pass',
    submissions: ['Guillotine', 'Front headlock attacks'],
    escapes: [],
    goodTransitions: ['Side Control (Top)', 'Half Guard (Top)', 'Standing'],
    badTransitions: ['Getting swept', 'Getting elevated'],
    strategy: 'Stay heavy, control posture, pass to side control',
    mirrorPosition: 'Butterfly Guard (Bottom)'
  },
  {
    position: 'X-Guard (Bottom)',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'Your legs control their legs in X formation - sweeping position',
    submissions: ['Straight Ankle Lock', 'Calf Slicer'],
    escapes: [],
    goodTransitions: ['Sweep to top', 'Single Leg X (Bottom)', 'Deep Half Guard (Bottom)'],
    badTransitions: ['Get passed', 'Leg drag'],
    strategy: 'Control with legs, sweep or enter leg attacks',
    mirrorPosition: 'X-Guard (Top)'
  },
  {
    position: 'X-Guard (Top)',
    score: 0,
    level: 'neutral',
    positionType: 'top',
    description: 'They have X-Guard on you - defend and pass',
    submissions: [],
    escapes: ['Clear the X', 'Step back'],
    goodTransitions: ['Side Control (Top)', 'Half Guard (Top)', 'Standing'],
    badTransitions: ['Getting swept', 'Leg attacks'],
    strategy: 'Stay balanced, clear their X control, pass to side',
    mirrorPosition: 'X-Guard (Bottom)'
  },
  {
    position: 'Single Leg X (Bottom)',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'You control one leg - sweeping and leg attack position',
    submissions: ['Straight Ankle Lock', 'Heel Hook (no-gi)'],
    escapes: [],
    goodTransitions: ['Sweep to top', 'X-Guard (Bottom)', 'Deep Half Guard (Bottom)'],
    badTransitions: ['Get passed', 'Leg drag'],
    strategy: 'Control one leg, sweep or enter leg locks',
    mirrorPosition: 'Single Leg X (Top)'
  },
  {
    position: 'Single Leg X (Top)',
    score: 0,
    level: 'neutral',
    positionType: 'top',
    description: 'They have Single Leg X on you - defend and pass',
    submissions: [],
    escapes: ['Clear the leg', 'Step free'],
    goodTransitions: ['Side Control (Top)', 'Half Guard (Top)', 'Standing'],
    badTransitions: ['Getting swept', 'Leg attacks'],
    strategy: 'Keep posture, clear their leg control, pass',
    mirrorPosition: 'Single Leg X (Bottom)'
  },

  // ═══════════════════════════════════════════════════════
  // DEFENSIVE LEVEL (Lower Map) - Bad Positions
  // ═══════════════════════════════════════════════════════
  {
    position: 'Side Control (Bottom)',
    score: -3,
    level: 'defensive',
    positionType: 'bottom',
    description: 'You are underneath someone in side control - being crushed',
    submissions: [],
    escapes: ['Shrimp to guard', 'Bridge and shrimp', 'Reguard', 'Escape to turtle'],
    goodTransitions: ['Half Guard (Bottom)', 'Closed Guard (Bottom)', 'Turtle (Bottom)'],
    badTransitions: ['Getting mounted', 'Giving up back', 'Getting submitted'],
    strategy: 'Create frames, shrimp to recover guard. Don\'t let them mount you.',
    mirrorPosition: 'Side Control (Top)'
  },
  {
    position: 'Knee on Belly (Bottom)',
    score: -2,
    level: 'defensive',
    positionType: 'bottom',
    description: 'Their knee is crushing your stomach - painful pressure',
    submissions: [],
    escapes: ['Push knee and reguard', 'Trap and roll'],
    goodTransitions: ['Closed Guard (Bottom)', 'Half Guard (Bottom)'],
    badTransitions: ['Getting mounted', 'Getting submitted'],
    strategy: 'Push the knee away immediately, recover guard before they mount',
    mirrorPosition: 'Knee on Belly (Top)'
  },
  {
    position: 'North-South (Bottom)',
    score: -3,
    level: 'defensive',
    positionType: 'bottom',
    description: 'They are head-to-head on top - heavy chest pressure',
    submissions: [],
    escapes: ['Bridge', 'Hip escape', 'Create space'],
    goodTransitions: ['Side Control (Bottom)', 'Turtle (Bottom)'],
    badTransitions: ['Getting choked', 'Getting mounted'],
    strategy: 'Bridge and create space, escape to less bad position',
    mirrorPosition: 'North-South (Top)'
  },
  {
    position: 'Half Guard (Bottom)',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'You have one of their legs trapped - defensive recovery position',
    submissions: ['Kimura', 'Arm Triangle', 'Darce'],
    escapes: ['Reguard', 'Sweep'],
    goodTransitions: ['Closed Guard (Bottom)', 'Sweep to top', 'Deep Half Guard (Bottom)'],
    badTransitions: ['Get flattened', 'Get mounted', 'Get passed'],
    strategy: 'Don\'t get flattened! Recover full guard or sweep.',
    mirrorPosition: 'Half Guard (Top)'
  },
  {
    position: 'Turtle (Bottom)',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'You are balled up on hands and knees - defensive shell',
    submissions: [],
    escapes: ['Granby roll', 'Sit through', 'Stand up'],
    goodTransitions: ['Closed Guard (Bottom)', 'Standing', 'Single leg'],
    badTransitions: ['Back Mount (Bottom)', 'Crucifix', 'Getting flattened'],
    strategy: 'TEMPORARY position only - recover guard or stand up FAST',
    mirrorPosition: 'Turtle (Top)'
  },
  {
    position: 'Deep Half Guard (Bottom)',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'You are deep under them - specialized sweeping position',
    submissions: [],
    escapes: [],
    goodTransitions: ['Sweep to top', 'Half Guard (Bottom)', 'Take back'],
    badTransitions: ['Get crushed', 'Darce choke'],
    strategy: 'Technical sweeping position - must know what you\'re doing',
    mirrorPosition: 'Deep Half Guard (Top)'
  },
  {
    position: 'Deep Half Guard (Top)',
    score: 1,
    level: 'advantageous',
    positionType: 'top',
    description: 'They are deep under you in deep half - maintain pressure and pass',
    submissions: ['Darce', 'Crucifix transition'],
    escapes: [],
    goodTransitions: ['Side Control (Top)', 'Back Mount (Top)', 'Half Guard (Top)'],
    badTransitions: ['Getting swept', 'They take your back'],
    strategy: 'Stay heavy, don\'t let them get under you, work to pass',
    mirrorPosition: 'Deep Half Guard (Bottom)'
  },

  // ═══════════════════════════════════════════════════════
  // CRITICAL LEVEL (Bottom of Map) - Worst Positions
  // ═══════════════════════════════════════════════════════
  {
    position: 'Mount (Bottom)',
    score: -4,
    level: 'critical',
    positionType: 'bottom',
    description: 'You are being mounted - they are sitting on your chest',
    submissions: [],
    escapes: ['Trap and roll (upa)', 'Elbow escape (shrimp)', 'Bridge and frame'],
    goodTransitions: ['Half Guard (Bottom)', 'Closed Guard (Bottom)'],
    badTransitions: ['Giving up back', 'Getting armbarred', 'Getting choked'],
    strategy: 'ESCAPE IMMEDIATELY - create frames, don\'t give up back, shrimp to guard',
    mirrorPosition: 'Mount (Top)'
  },
  {
    position: 'Back Mount (Bottom)',
    score: -4,
    level: 'critical',
    positionType: 'bottom',
    description: 'They have your back with hooks in - worst position in BJJ',
    submissions: [],
    escapes: ['Hand fight', 'Hip escape', 'Roll forward', 'Remove hooks'],
    goodTransitions: ['Turtle (Bottom)', 'Half Guard (Bottom)'],
    badTransitions: ['Getting choked', 'Getting finished'],
    strategy: 'SURVIVE - protect neck at all costs, hand fight, escape hooks',
    mirrorPosition: 'Back Mount (Top)'
  },
];

// Strategic transitions - now includes moves UP the map (escapes) and DOWN the map (being passed/swept)
export const strategicPaths: StrategicPath[] = [
  // ═══════ TOP POSITIONS ═══════
  // From Back Mount (Top)
  { from: 'Back Mount (Top)', to: 'Mount (Top)', transitionName: 'Lose Hooks', priority: 'low', type: 'maintain' },

  // From Mount (Top)
  { from: 'Mount (Top)', to: 'Back Mount (Top)', transitionName: 'Gift Wrap → Back Take', priority: 'high', type: 'advance' },
  { from: 'Mount (Top)', to: 'Side Control (Top)', transitionName: 'Step Over to Side', priority: 'medium', type: 'maintain' },

  // From Side Control (Top)
  { from: 'Side Control (Top)', to: 'Mount (Top)', transitionName: 'Step Over Mount', priority: 'high', type: 'advance' },
  { from: 'Side Control (Top)', to: 'North-South (Top)', transitionName: 'Switch to N/S', priority: 'medium', type: 'maintain' },
  { from: 'Side Control (Top)', to: 'Knee on Belly (Top)', transitionName: 'Knee Slice to KOB', priority: 'medium', type: 'maintain' },
  { from: 'Side Control (Top)', to: 'Back Mount (Top)', transitionName: 'Back Take', priority: 'high', type: 'advance' },

  // From Knee on Belly (Top)
  { from: 'Knee on Belly (Top)', to: 'Mount (Top)', transitionName: 'Step to Mount', priority: 'high', type: 'advance' },
  { from: 'Knee on Belly (Top)', to: 'Side Control (Top)', transitionName: 'Drop to Side', priority: 'medium', type: 'maintain' },

  // From North-South (Top)
  { from: 'North-South (Top)', to: 'Mount (Top)', transitionName: 'Spin to Mount', priority: 'high', type: 'advance' },
  { from: 'North-South (Top)', to: 'Side Control (Top)', transitionName: 'Return to Side', priority: 'medium', type: 'maintain' },

  // From Closed Guard (Top) - passing
  { from: 'Closed Guard (Top)', to: 'Side Control (Top)', transitionName: 'Guard Pass', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Top)', to: 'Half Guard (Top)', transitionName: 'Partial Pass', priority: 'medium', type: 'improve' },
  { from: 'Closed Guard (Top)', to: 'Standing', transitionName: 'Stand Up', priority: 'medium', type: 'transition' },

  // From Half Guard (Top)
  { from: 'Half Guard (Top)', to: 'Side Control (Top)', transitionName: 'Complete Pass', priority: 'high', type: 'improve' },
  { from: 'Half Guard (Top)', to: 'Mount (Top)', transitionName: 'Jump to Mount', priority: 'high', type: 'improve' },
  { from: 'Half Guard (Top)', to: 'Back Mount (Top)', transitionName: 'Take Back', priority: 'high', type: 'improve' },

  // From Turtle (Top) - attacking
  { from: 'Turtle (Top)', to: 'Back Mount (Top)', transitionName: 'Get Hooks In', priority: 'high', type: 'improve' },
  { from: 'Turtle (Top)', to: 'Side Control (Top)', transitionName: 'Break Down to Side', priority: 'medium', type: 'improve' },

  // ═══════ NEUTRAL/BOTTOM POSITIONS - SWEEPS (Move UP the map) ═══════
  // From Closed Guard (Bottom) - sweeping
  { from: 'Closed Guard (Bottom)', to: 'Mount (Top)', transitionName: 'Scissor Sweep', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Side Control (Top)', transitionName: 'Hip Bump Sweep', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Back Mount (Top)', transitionName: 'Back Take from Guard', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Butterfly Guard (Bottom)', transitionName: 'Open to Butterfly', priority: 'medium', type: 'transition' },
  { from: 'Closed Guard (Bottom)', to: 'Standing', transitionName: 'Technical Standup', priority: 'medium', type: 'transition' },

  // From Butterfly Guard (Bottom)
  { from: 'Butterfly Guard (Bottom)', to: 'Mount (Top)', transitionName: 'Butterfly Sweep', priority: 'high', type: 'improve' },
  { from: 'Butterfly Guard (Bottom)', to: 'Side Control (Top)', transitionName: 'Butterfly Sweep to Side', priority: 'high', type: 'improve' },
  { from: 'Butterfly Guard (Bottom)', to: 'X-Guard (Bottom)', transitionName: 'Enter X-Guard', priority: 'medium', type: 'transition' },

  // From X-Guard (Bottom)
  { from: 'X-Guard (Bottom)', to: 'Mount (Top)', transitionName: 'X-Guard Sweep', priority: 'high', type: 'improve' },
  { from: 'X-Guard (Bottom)', to: 'Side Control (Top)', transitionName: 'Sweep to Side', priority: 'high', type: 'improve' },

  // From Standing
  { from: 'Standing', to: 'Side Control (Top)', transitionName: 'Takedown to Side', priority: 'high', type: 'improve' },
  { from: 'Standing', to: 'Mount (Top)', transitionName: 'Takedown to Mount', priority: 'high', type: 'improve' },
  { from: 'Standing', to: 'Closed Guard (Bottom)', transitionName: 'Pull Guard', priority: 'medium', type: 'transition' },

  // ═══════ BAD POSITIONS - ESCAPES (Move UP the map) ═══════
  // From Side Control (Bottom) - escaping
  { from: 'Side Control (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Reguard', priority: 'high', type: 'escape' },
  { from: 'Side Control (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Recover Half Guard', priority: 'high', type: 'escape' },
  { from: 'Side Control (Bottom)', to: 'Turtle (Bottom)', transitionName: 'Escape to Turtle', priority: 'medium', type: 'escape' },

  // From Knee on Belly (Bottom)
  { from: 'Knee on Belly (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Push Knee, Reguard', priority: 'high', type: 'escape' },
  { from: 'Knee on Belly (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Recover Half', priority: 'medium', type: 'escape' },

  // From North-South (Bottom)
  { from: 'North-South (Bottom)', to: 'Side Control (Bottom)', transitionName: 'Bridge Away', priority: 'medium', type: 'escape' },
  { from: 'North-South (Bottom)', to: 'Turtle (Bottom)', transitionName: 'Escape to Turtle', priority: 'medium', type: 'escape' },

  // From Half Guard (Bottom)
  { from: 'Half Guard (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Reguard', priority: 'high', type: 'escape' },
  { from: 'Half Guard (Bottom)', to: 'Mount (Top)', transitionName: 'Old School Sweep', priority: 'high', type: 'improve' },
  { from: 'Half Guard (Bottom)', to: 'Deep Half Guard (Bottom)', transitionName: 'Enter Deep Half', priority: 'medium', type: 'transition' },

  // From Deep Half Guard (Bottom)
  { from: 'Deep Half Guard (Bottom)', to: 'Mount (Top)', transitionName: 'Deep Half Sweep', priority: 'high', type: 'improve' },
  { from: 'Deep Half Guard (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Return to Half', priority: 'medium', type: 'maintain' },
  { from: 'Deep Half Guard (Bottom)', to: 'Back Mount (Top)', transitionName: 'Back Take', priority: 'high', type: 'improve' },

  // From Turtle (Bottom) - escaping
  { from: 'Turtle (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Granby Roll to Guard', priority: 'high', type: 'escape' },
  { from: 'Turtle (Bottom)', to: 'Standing', transitionName: 'Stand Up', priority: 'medium', type: 'escape' },
  { from: 'Turtle (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Sit to Half', priority: 'medium', type: 'escape' },

  // ═══════ WORST POSITIONS - SURVIVAL ESCAPES ═══════
  // From Mount (Bottom)
  { from: 'Mount (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Trap and Roll', priority: 'high', type: 'escape' },
  { from: 'Mount (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Elbow Escape to Guard', priority: 'high', type: 'escape' },
  { from: 'Mount (Bottom)', to: 'Turtle (Bottom)', transitionName: 'Bridge to Turtle', priority: 'medium', type: 'escape' },

  // From Back Mount (Bottom)
  { from: 'Back Mount (Bottom)', to: 'Turtle (Bottom)', transitionName: 'Remove Hooks, Turtle', priority: 'high', type: 'escape' },
  { from: 'Back Mount (Bottom)', to: 'Half Guard (Bottom)', transitionName: 'Hip Escape', priority: 'medium', type: 'escape' },
  { from: 'Back Mount (Bottom)', to: 'Side Control (Bottom)', transitionName: 'Roll to Side', priority: 'medium', type: 'escape' },
];

// Submission database
export const submissionMap: Record<string, SubmissionData[]> = {
  'Back Mount (Top)': [
    { name: 'Rear Naked Choke', difficulty: 'medium', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=QRyna08EHCM' },
    { name: 'Bow and Arrow', difficulty: 'medium', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=fXJW0AMTdw4' },
    { name: 'Clock Choke', difficulty: 'high', successRate: 'medium', time: 'medium' },
    { name: 'Armbar from Back', difficulty: 'high', successRate: 'medium', time: 'slow' }
  ],
  'Mount (Top)': [
    { name: 'Armbar', difficulty: 'low', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=BoIJw8mzm0s' },
    { name: 'Americana', difficulty: 'low', successRate: 'medium', time: 'medium' },
    { name: 'Ezekiel Choke', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Triangle from Mount', difficulty: 'high', successRate: 'medium', time: 'slow' },
    { name: 'Cross Collar Choke', difficulty: 'medium', successRate: 'high', time: 'medium' }
  ],
  'Side Control (Top)': [
    { name: 'Kimura', difficulty: 'medium', successRate: 'high', time: 'medium' },
    { name: 'Americana', difficulty: 'low', successRate: 'medium', time: 'medium' },
    { name: 'Arm Triangle', difficulty: 'medium', successRate: 'high', time: 'fast' },
    { name: 'Paper Cutter Choke', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'Closed Guard (Bottom)': [
    { name: 'Triangle', difficulty: 'medium', successRate: 'high', time: 'medium' },
    { name: 'Armbar', difficulty: 'medium', successRate: 'high', time: 'fast' },
    { name: 'Guillotine', difficulty: 'low', successRate: 'medium', time: 'fast' },
    { name: 'Omoplata', difficulty: 'high', successRate: 'low', time: 'slow' },
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'Knee on Belly (Top)': [
    { name: 'Baseball Bat Choke', difficulty: 'medium', successRate: 'medium', time: 'fast' },
    { name: 'Armbar', difficulty: 'low', successRate: 'medium', time: 'fast' }
  ],
  'North-South (Top)': [
    { name: 'North-South Choke', difficulty: 'high', successRate: 'medium', time: 'medium' },
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'Butterfly Guard (Bottom)': [
    { name: 'Guillotine', difficulty: 'low', successRate: 'medium', time: 'fast' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'medium' },
    { name: 'Armbar', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'X-Guard (Bottom)': [
    { name: 'Straight Ankle Lock', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Calf Slicer', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Half Guard (Bottom)': [
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Turtle (Top)': [
    { name: 'Clock Choke', difficulty: 'high', successRate: 'medium', time: 'medium' },
    { name: 'Guillotine', difficulty: 'medium', successRate: 'medium', time: 'fast' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Half Guard (Top)': [
    { name: 'Darce', difficulty: 'high', successRate: 'medium', time: 'medium' },
    { name: 'Anaconda', difficulty: 'high', successRate: 'medium', time: 'medium' }
  ],
  'Standing': [
    { name: 'Guillotine', difficulty: 'medium', successRate: 'low', time: 'fast' },
    { name: 'Standing Darce', difficulty: 'high', successRate: 'low', time: 'medium' }
  ]
};

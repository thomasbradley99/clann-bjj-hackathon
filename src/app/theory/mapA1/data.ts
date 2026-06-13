// BJJ Positional Hierarchy - Organized by dominance levels
// Ported from 3D version for cleaner 2D layout

export interface Position {
  position: string;
  score: number;
  level: 'dominant' | 'advantageous' | 'neutral' | 'defensive';
  positionType: 'top' | 'bottom' | 'standing'; // Color coding for gameplay style
  description: string;
  submissions: string[];
  escapes: string[];
  goodTransitions: string[];
  badTransitions: string[];
  strategy: string;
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

// Hierarchy levels for Y-axis layout
export const hierarchyLevels = {
  dominant: { y: 10 },
  advantageous: { y: 35 },
  neutral: { y: 60 },
  defensive: { y: 85 },
};

// Color scheme based on position type (top/bottom/standing)
export const positionTypeColors = {
  top: '#ff0000',      // Red - Playing on top (passing, attacking from top)
  bottom: '#0088ff',   // Blue - Playing from bottom (guard game)
  standing: '#ffffff', // White - Standing/neutral positions
};

// Position database
export const positionalHierarchy: Position[] = [
  // DOMINANT LEVEL (Top)
  {
    position: 'Back Mount',
    score: 4,
    level: 'dominant',
    positionType: 'top',
    description: 'Highest control - behind opponent with hooks in',
    submissions: ['Rear Naked Choke', 'Bow and Arrow', 'Clock Choke', 'Armbar from Back'],
    escapes: ['Hand Fight', 'Hip Escape', 'Roll Forward'],
    goodTransitions: ['Mount (if lose hooks)', 'Stay and Submit'],
    badTransitions: ['Turtle', 'Closed Guard (Bottom)'],
    strategy: 'Finish the fight - high submission rate from here'
  },
  {
    position: 'Mount',
    score: 4,
    level: 'dominant',
    positionType: 'top',
    description: 'Strong top control - sitting on chest',
    submissions: ['Armbar', 'Ezekiel', 'Americana', 'Triangle', 'Cross Collar Choke'],
    escapes: ['Trap and Roll', 'Elbow Escape', 'Bridge'],
    goodTransitions: ['Back Mount', 'S-Mount', 'Technical Mount'],
    badTransitions: ['Half Guard (Bottom)', 'Closed Guard (Bottom)'],
    strategy: 'Advance to back or submit - maintain heavy pressure'
  },

  // ADVANTAGEOUS LEVEL
  {
    position: 'Side Control',
    score: 3,
    level: 'advantageous',
    positionType: 'top',
    description: 'Perpendicular control across chest',
    submissions: ['Kimura', 'Americana', 'Arm Triangle', 'Paper Cutter Choke'],
    escapes: ['Shrimp', 'Bridge and Shrimp', 'Reguard'],
    goodTransitions: ['Mount', 'North-South', 'Knee on Belly', 'Back Mount'],
    badTransitions: ['Half Guard (Bottom)', 'Closed Guard (Bottom)', 'Bottom escapes'],
    strategy: 'Advance to mount or back, or submit directly'
  },
  {
    position: 'Knee on Belly',
    score: 2,
    level: 'advantageous',
    positionType: 'top',
    description: 'Mobile pressure position',
    submissions: ['Baseball Bat Choke', 'Armbar', 'Collar Chokes'],
    escapes: ['Push Knee and Reguard', 'Trap and Roll'],
    goodTransitions: ['Mount', 'Side Control', 'Back Mount'],
    badTransitions: ['Closed Guard (Bottom) Recovery'],
    strategy: 'High pressure, mobile, good for submissions and transitions'
  },
  {
    position: 'North-South',
    score: 3,
    level: 'advantageous',
    positionType: 'top',
    description: 'Head-to-head control',
    submissions: ['North-South Choke', 'Kimura', 'Arm Triangle'],
    escapes: ['Bridge', 'Hip Escape'],
    goodTransitions: ['Mount', 'Side Control', 'Arm Attacks'],
    badTransitions: ['Closed Guard (Bottom) Recovery'],
    strategy: 'Strong control but harder to maintain'
  },

  // NEUTRAL LEVEL
  {
    position: 'Closed Guard (Bottom)',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'Bottom attacking position - legs wrapped around opponent',
    submissions: ['Triangle', 'Armbar', 'Guillotine', 'Kimura', 'Omoplata'],
    escapes: ['Stand and Pass', 'Break Guard'],
    goodTransitions: ['Sweep to Mount', 'Sweep to Side Control', 'Back Mount', 'Standing'],
    badTransitions: ['Get Passed', 'Mounted', 'Back Taken'],
    strategy: 'Attack or sweep - dont let them pass'
  },
  {
    position: 'Butterfly Guard',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'Active sweeping guard with hooks',
    submissions: ['Guillotine', 'Darce', 'Armbar'],
    escapes: [],
    goodTransitions: ['Sweep to Mount', 'Sweep to Side Control', 'X-Guard', 'Single Leg X'],
    badTransitions: ['Get Passed', 'Half Guard (Bottom)'],
    strategy: 'Highly mobile, focus on sweeps and back takes'
  },
  {
    position: 'X-Guard',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'Leg-based sweeping position',
    submissions: ['Straight Ankle Lock', 'Calf Slicer'],
    escapes: [],
    goodTransitions: ['Sweep to Top', 'Single Leg X', 'Deep Half Guard'],
    badTransitions: ['Get Passed', 'Leg Drag'],
    strategy: 'Strong sweeping position, control with legs'
  },
  {
    position: 'Single Leg X',
    score: 0,
    level: 'neutral',
    positionType: 'bottom',
    description: 'One-leg control position',
    submissions: ['Straight Ankle Lock', 'Heel Hook (no-gi)'],
    escapes: [],
    goodTransitions: ['Sweep to Top', 'X-Guard', 'Leg Entanglement'],
    badTransitions: ['Get Passed', 'Leg Drag'],
    strategy: 'Control one leg, sweep or enter leg locks'
  },
  {
    position: 'Standing',
    score: 0,
    level: 'neutral',
    positionType: 'standing',
    description: 'Takedown phase - both fighters standing',
    submissions: ['Guillotine', 'Standing Arm Triangle', 'Standing Darce'],
    escapes: ['Break Grips', 'Circle Away'],
    goodTransitions: ['Takedown to Top', 'Closed Guard (Bottom)', 'Throw'],
    badTransitions: ['Get Taken Down', 'Guard Pull to Bottom'],
    strategy: 'Control grips, get takedown for points'
  },

  // DEFENSIVE LEVEL (Bottom)
  {
    position: 'Half Guard (Bottom)',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'Defensive recovery position - one leg trapped',
    submissions: ['Kimura', 'Arm Triangle', 'Darce'],
    escapes: ['Reguard', 'Sweep'],
    goodTransitions: ['Closed Guard (Bottom)', 'Sweep to Top', 'Deep Half Guard', 'Single Leg X'],
    badTransitions: ['Get Flattened', 'Mounted', 'Side Control'],
    strategy: 'Recover guard or sweep - dont get flattened'
  },
  {
    position: 'Deep Half Guard',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'Under opponent, sweeping position',
    submissions: [],
    escapes: [],
    goodTransitions: ['Sweep to Top', 'Half Guard (Bottom)', 'Take Back'],
    badTransitions: ['Get Crushed', 'Darce Choke'],
    strategy: 'Specialized sweeping position - must be technical'
  },
  {
    position: 'Turtle',
    score: 0,
    level: 'defensive',
    positionType: 'bottom',
    description: 'Defensive shell position - hands and knees',
    submissions: ['Clock Choke', 'Guillotine', 'Darce', 'Crucifix'],
    escapes: ['Granby Roll', 'Sit Through', 'Stand Up'],
    goodTransitions: ['Closed Guard (Bottom) Recovery', 'Standing', 'Single Leg'],
    badTransitions: ['Back Mount', 'Crucifix', 'Get Flattened'],
    strategy: 'Temporary defense - recover guard or stand'
  },
];

// Strategic transitions with specific technique names
export const strategicPaths: StrategicPath[] = [
  // From Back Mount
  { from: 'Back Mount', to: 'Mount', transitionName: 'Lose Hooks', priority: 'low', type: 'maintain' },

  // From Mount
  { from: 'Mount', to: 'Back Mount', transitionName: 'Gift Wrap → Back Take', priority: 'high', type: 'advance' },
  { from: 'Mount', to: 'Side Control', transitionName: 'Step Over', priority: 'medium', type: 'maintain' },

  // From Side Control
  { from: 'Side Control', to: 'Mount', transitionName: 'Step Over Mount', priority: 'high', type: 'advance' },
  { from: 'Side Control', to: 'North-South', transitionName: 'Switch to N/S', priority: 'medium', type: 'maintain' },
  { from: 'Side Control', to: 'Knee on Belly', transitionName: 'Knee Slice to KOB', priority: 'medium', type: 'maintain' },
  { from: 'Side Control', to: 'Back Mount', transitionName: 'Back Take from Side', priority: 'high', type: 'advance' },

  // From Knee on Belly
  { from: 'Knee on Belly', to: 'Mount', transitionName: 'Step to Mount', priority: 'high', type: 'advance' },
  { from: 'Knee on Belly', to: 'Side Control', transitionName: 'Drop to Side', priority: 'medium', type: 'maintain' },

  // From North-South
  { from: 'North-South', to: 'Mount', transitionName: 'Spin to Mount', priority: 'high', type: 'advance' },
  { from: 'North-South', to: 'Side Control', transitionName: 'Return to Side', priority: 'medium', type: 'maintain' },

  // From Closed Guard
  { from: 'Closed Guard (Bottom)', to: 'Mount', transitionName: 'Scissor Sweep', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Side Control', transitionName: 'Hip Bump Sweep', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Back Mount', transitionName: 'Back Take', priority: 'high', type: 'improve' },
  { from: 'Closed Guard (Bottom)', to: 'Butterfly Guard', transitionName: 'Open to Butterfly', priority: 'medium', type: 'transition' },
  { from: 'Closed Guard (Bottom)', to: 'Standing', transitionName: 'Stand Up', priority: 'medium', type: 'transition' },

  // From Butterfly Guard
  { from: 'Butterfly Guard', to: 'Mount', transitionName: 'Butterfly Sweep', priority: 'high', type: 'improve' },
  { from: 'Butterfly Guard', to: 'Side Control', transitionName: 'Butterfly Sweep to Side', priority: 'high', type: 'improve' },
  { from: 'Butterfly Guard', to: 'X-Guard', transitionName: 'Enter X-Guard', priority: 'medium', type: 'transition' },
  { from: 'Butterfly Guard', to: 'Single Leg X', transitionName: 'Enter SLX', priority: 'medium', type: 'transition' },

  // From X-Guard
  { from: 'X-Guard', to: 'Mount', transitionName: 'X-Guard Sweep', priority: 'high', type: 'improve' },
  { from: 'X-Guard', to: 'Single Leg X', transitionName: 'Transition to SLX', priority: 'medium', type: 'transition' },
  { from: 'X-Guard', to: 'Deep Half Guard', transitionName: 'Enter Deep Half', priority: 'medium', type: 'transition' },

  // From Single Leg X
  { from: 'Single Leg X', to: 'Mount', transitionName: 'SLX Sweep', priority: 'high', type: 'improve' },
  { from: 'Single Leg X', to: 'X-Guard', transitionName: 'Transition to X', priority: 'medium', type: 'transition' },

  // From Half Guard
  { from: 'Half Guard (Bottom)', to: 'Closed Guard (Bottom)', transitionName: 'Reguard', priority: 'high', type: 'improve' },
  { from: 'Half Guard (Bottom)', to: 'Mount', transitionName: 'Old School Sweep', priority: 'high', type: 'improve' },
  { from: 'Half Guard (Bottom)', to: 'Deep Half Guard', transitionName: 'Enter Deep Half', priority: 'medium', type: 'transition' },
  { from: 'Half Guard (Bottom)', to: 'Single Leg X', transitionName: 'Enter SLX', priority: 'medium', type: 'transition' },

  // From Deep Half Guard
  { from: 'Deep Half Guard', to: 'Mount', transitionName: 'Deep Half Sweep', priority: 'high', type: 'improve' },
  { from: 'Deep Half Guard', to: 'Half Guard (Bottom)', transitionName: 'Return to Half', priority: 'medium', type: 'maintain' },
  { from: 'Deep Half Guard', to: 'Back Mount', transitionName: 'Back Take from Deep Half', priority: 'high', type: 'improve' },

  // From Turtle
  { from: 'Turtle', to: 'Closed Guard (Bottom)', transitionName: 'Granby Roll', priority: 'high', type: 'escape' },
  { from: 'Turtle', to: 'Standing', transitionName: 'Stand Up', priority: 'medium', type: 'escape' },

  // From Standing
  { from: 'Standing', to: 'Side Control', transitionName: 'Takedown', priority: 'high', type: 'improve' },
  { from: 'Standing', to: 'Mount', transitionName: 'Takedown to Mount', priority: 'high', type: 'improve' },
  { from: 'Standing', to: 'Closed Guard (Bottom)', transitionName: 'Pull Guard', priority: 'medium', type: 'transition' },
];

// Submission database
export const submissionMap: Record<string, SubmissionData[]> = {
  'Back Mount': [
    { name: 'Rear Naked Choke', difficulty: 'medium', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=QRyna08EHCM' },
    { name: 'Bow and Arrow', difficulty: 'medium', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=fXJW0AMTdw4' },
    { name: 'Clock Choke', difficulty: 'high', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=8X4Gv4gHDKA' },
    { name: 'Armbar from Back', difficulty: 'high', successRate: 'medium', time: 'slow', videoUrl: 'https://www.youtube.com/watch?v=Jz5cCHfNdOg' }
  ],
  'Mount': [
    { name: 'Armbar', difficulty: 'low', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=BoIJw8mzm0s' },
    { name: 'Americana', difficulty: 'low', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=WUCdSxmDDPQ' },
    { name: 'Ezekiel Choke', difficulty: 'medium', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=F6s8vxhWlJo' },
    { name: 'Triangle from Mount', difficulty: 'high', successRate: 'medium', time: 'slow', videoUrl: 'https://www.youtube.com/watch?v=aFLhVPPt4Ic' },
    { name: 'Cross Collar Choke', difficulty: 'medium', successRate: 'high', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=8E8hGU7bfXc' }
  ],
  'Side Control': [
    { name: 'Kimura', difficulty: 'medium', successRate: 'high', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=F2DdmkE36SA' },
    { name: 'Americana', difficulty: 'low', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=WUCdSxmDDPQ' },
    { name: 'Arm Triangle', difficulty: 'medium', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=02FCA6YrZwQ' },
    { name: 'Paper Cutter Choke', difficulty: 'medium', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=3Vxa_ow5O8w' }
  ],
  'Closed Guard (Bottom)': [
    { name: 'Triangle', difficulty: 'medium', successRate: 'high', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=qCLREgd7XFk' },
    { name: 'Armbar', difficulty: 'medium', successRate: 'high', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=v5b0Bf9NEOk' },
    { name: 'Guillotine', difficulty: 'low', successRate: 'medium', time: 'fast', videoUrl: 'https://www.youtube.com/watch?v=8E2i_eX7UZU' },
    { name: 'Omoplata', difficulty: 'high', successRate: 'low', time: 'slow', videoUrl: 'https://www.youtube.com/watch?v=q_dQH_0HbIo' },
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium', videoUrl: 'https://www.youtube.com/watch?v=F2DdmkE36SA' }
  ],
  'Knee on Belly': [
    { name: 'Baseball Bat Choke', difficulty: 'medium', successRate: 'medium', time: 'fast' },
    { name: 'Armbar', difficulty: 'low', successRate: 'medium', time: 'fast' }
  ],
  'North-South': [
    { name: 'North-South Choke', difficulty: 'high', successRate: 'medium', time: 'medium' },
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'Butterfly Guard': [
    { name: 'Guillotine', difficulty: 'low', successRate: 'medium', time: 'fast' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'medium' },
    { name: 'Armbar', difficulty: 'medium', successRate: 'medium', time: 'medium' }
  ],
  'X-Guard': [
    { name: 'Straight Ankle Lock', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Calf Slicer', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Single Leg X': [
    { name: 'Straight Ankle Lock', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Heel Hook', difficulty: 'high', successRate: 'high', time: 'fast' }
  ],
  'Half Guard (Bottom)': [
    { name: 'Kimura', difficulty: 'medium', successRate: 'medium', time: 'medium' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Deep Half Guard': [],
  'Turtle': [
    { name: 'Clock Choke', difficulty: 'high', successRate: 'low', time: 'slow' },
    { name: 'Darce', difficulty: 'high', successRate: 'low', time: 'slow' }
  ],
  'Standing': [
    { name: 'Guillotine', difficulty: 'medium', successRate: 'low', time: 'fast' },
    { name: 'Standing Darce', difficulty: 'high', successRate: 'low', time: 'medium' }
  ]
};

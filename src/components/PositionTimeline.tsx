'use client';

import React, { useRef, useState } from 'react';

interface PositionSegment {
  position: string;
  start: number;
  end: number;
}

interface Submission {
  fighter: string;
  type: string;
  timestamp: number;
  from_position: string;
  completed: boolean;
}

interface PositionTimelineData {
  duration_seconds: number;
  fighter_timelines: {
    [fighterId: string]: PositionSegment[];
  };
  submissions: Submission[];
}

interface PointsEvent {
  timestamp: number;
  fighter: string;
  points: number;
  title: string;
}

interface PositionTimelineProps {
  data: PositionTimelineData;
  currentTime: number;
  onSeek: (time: number) => void;
  selectedFighterId?: string;
  events?: any[];
}

// Map positions to hierarchy levels (Y-axis)
const POSITION_HIERARCHY: { [key: string]: number } = {
  // Dominant (5%)
  mount: 5,
  back_control: 5,

  // Advantageous (25%)
  side_control: 25,
  knee_on_belly: 25,
  north_south: 25,
  half_guard: 25, // (top perspective)
  turtle: 25, // (top perspective)

  // Neutral (50%)
  closed_guard: 50,
  open_guard: 50,
  butterfly_guard: 50,
  de_la_riva: 50,
  spider_guard: 50,
  standing: 50,
  scramble: 50,
  takedown_attempt: 50,

  // Defensive (75%)
  side_control_bottom: 75,
  half_guard_bottom: 75,
  turtle_bottom: 75,
  knee_on_belly_bottom: 75,
  north_south_bottom: 75,

  // Critical (95%)
  being_mounted: 95,
  back_taken: 95,
};

// Colors for hierarchy levels - matching app theme
const HIERARCHY_COLORS: { [key: number]: string } = {
  5: '#00ff88',   // Green - Dominant
  25: '#FFD700',  // Gold - Advantageous
  50: '#ffffff',  // White - Neutral
  75: '#ff6b6b',  // Red - Defensive
  95: '#ff0000',  // Bright Red - Critical
};

const formatPosition = (position: string): string => {
  return position
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const formatTime = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

// Collision detection and position adjustment
const adjustPositionsForCollision = <T extends {timestamp: number}>(events: T[], duration: number): T[] => {
  const minSpacing = 0.02; // Minimum 2% spacing between events (reduced from 5%)
  const adjustedEvents = [...events].sort((a, b) => a.timestamp - b.timestamp);
  
  for (let i = 1; i < adjustedEvents.length; i++) {
    const current = adjustedEvents[i];
    const previous = adjustedEvents[i - 1];
    
    // Calculate if events are too close
    const timeDiff = current.timestamp - previous.timestamp;
    const minTimeSpacing = minSpacing * duration;
    
    if (timeDiff < minTimeSpacing) {
      // Push current event just enough to avoid overlap
      current.timestamp = previous.timestamp + minTimeSpacing;
    }
  }
  
  return adjustedEvents;
};

// Calculate smooth line of best fit through position data
const calculatePositionTrendLine = (timeline: Array<{start: number, end: number, position: string}>, duration: number) => {
  if (!timeline || timeline.length === 0) return '';
  
  const timelinePaddingX = 3;
  const effectiveTimelineWidth = 100 - (2 * timelinePaddingX);
  
  // Create much smoother curve using cubic bezier curves with better control points
  let path = '';
  
  // Sample more points for smoother interpolation
  const numSamples = 100;
  const smoothPoints = [];
  
  for (let i = 0; i < numSamples; i++) {
    const time = (i / (numSamples - 1)) * duration;
    
    // Find which position segment this time falls into
    const segment = timeline.find(seg => time >= seg.start && time <= seg.end);
    if (segment) {
      const y = POSITION_HIERARCHY[segment.position] || 50;
      const x = timelinePaddingX + (time / duration) * effectiveTimelineWidth;
      smoothPoints.push({ x, y });
    }
  }
  
  if (smoothPoints.length < 2) return '';
  
  // Apply additional smoothing using moving average
  const smoothedPoints = [];
  const windowSize = 5;
  
  for (let i = 0; i < smoothPoints.length; i++) {
    const start = Math.max(0, i - windowSize);
    const end = Math.min(smoothPoints.length - 1, i + windowSize);
    const window = smoothPoints.slice(start, end + 1);
    
    const avgX = window.reduce((sum, point) => sum + point.x, 0) / window.length;
    const avgY = window.reduce((sum, point) => sum + point.y, 0) / window.length;
    
    smoothedPoints.push({ x: avgX, y: avgY });
  }
  
  // Create smooth cubic bezier path using absolute coordinates
  path = `M ${smoothedPoints[0].x} ${smoothedPoints[0].y}`;
  
  for (let i = 1; i < smoothedPoints.length - 1; i++) {
    const current = smoothedPoints[i];
    const next = smoothedPoints[i + 1];
    
    // Calculate control points for smooth cubic bezier
    const controlX1 = current.x + (next.x - smoothedPoints[i - 1].x) * 0.1;
    const controlY1 = current.y + (next.y - smoothedPoints[i - 1].y) * 0.1;
    const controlX2 = current.x + (next.x - current.x) * 0.9;
    const controlY2 = current.y + (next.y - current.y) * 0.9;
    
    path += ` C ${controlX1} ${controlY1} ${controlX2} ${controlY2} ${next.x} ${next.y}`;
  }
  
  return path;
};

// Position inversion mapping - what position looks like from the other fighter's perspective
const POSITION_INVERSION: { [key: string]: string } = {
  // Dominant positions become critical for opponent
  'mount': 'being_mounted',
  'back_control': 'back_taken',
  
  // Advantageous positions become defensive for opponent  
  'side_control': 'side_control_bottom',
  'knee_on_belly': 'knee_on_belly_bottom',
  'north_south': 'north_south_bottom',
  'half_guard': 'half_guard_bottom', // (top becomes bottom)
  'turtle': 'turtle_bottom', // (top becomes bottom)
  
  // Neutral positions stay neutral
  'closed_guard': 'closed_guard',
  'open_guard': 'open_guard',
  'butterfly_guard': 'butterfly_guard',
  'de_la_riva': 'de_la_riva',
  'spider_guard': 'spider_guard',
  'standing': 'standing',
  'scramble': 'scramble',
  'takedown_attempt': 'takedown_attempt',
  
  // Defensive positions become advantageous for opponent
  'side_control_bottom': 'side_control',
  'half_guard_bottom': 'half_guard',
  'turtle_bottom': 'turtle',
  'knee_on_belly_bottom': 'knee_on_belly',
  'north_south_bottom': 'north_south',
  
  // Critical positions become dominant for opponent
  'being_mounted': 'mount',
  'back_taken': 'back_control',
};

export default function PositionTimeline({ data, currentTime, onSeek, selectedFighterId, events = [] }: PositionTimelineProps) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);
  const [hoveredPosition, setHoveredPosition] = useState<PositionSegment | null>(null);

  if (!data || !data.fighter_timelines) {
    return null;
  }

  const duration = data.duration_seconds;
  const fighterIds = Object.keys(data.fighter_timelines);
  
  // Always use the first fighter's timeline as the base
  const baseFighterId = fighterIds[0];
  const baseTimeline = data.fighter_timelines[baseFighterId] || [];
  
  // If selected fighter is different, invert the positions
  const isInverted = selectedFighterId && selectedFighterId !== baseFighterId;
  const timeline = isInverted 
    ? baseTimeline.map(segment => ({
        ...segment,
        position: POSITION_INVERSION[segment.position] || segment.position
      }))
    : baseTimeline;
    
  // Use submissions from position_timeline (as per DATA_CONTRACT.md)
  const submissions = data.submissions || [];

  // Extract points events from the events data
  const pointsEvents: PointsEvent[] = [];
  events.forEach(event => {
    if (event.perspectives) {
      Object.entries(event.perspectives).forEach(([fighterId, perspective]: [string, any]) => {
        const points = perspective.points || 0;
        if (points > 0) {
          pointsEvents.push({
            timestamp: event.timestamp,
            fighter: fighterId,
            points: points,
            title: event.title || 'Points gained'
          });
        }
      });
    }
  });

  // Sort points events by timestamp
  pointsEvents.sort((a, b) => a.timestamp - b.timestamp);

  // Timeline padding - 3% on each side
  const timelinePaddingX = 3;
  const effectiveTimelineWidth = 100 - (2 * timelinePaddingX);

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = clickX / rect.width;
    
    // Adjust for padding
    const adjustedPercent = Math.max(0, Math.min(1, (percent * 100 - timelinePaddingX) / effectiveTimelineWidth));
    const seekTime = adjustedPercent * duration;
    onSeek(seekTime);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const hoverX = e.clientX - rect.left;
    const percent = hoverX / rect.width;
    
    // Adjust for padding
    const adjustedPercent = Math.max(0, Math.min(1, (percent * 100 - timelinePaddingX) / effectiveTimelineWidth));
    const time = adjustedPercent * duration;
    setHoveredTime(time);

    // Find which position is at this time
    const pos = timeline.find(seg => time >= seg.start && time < seg.end);
    setHoveredPosition(pos || null);
  };

  const handleMouseLeave = () => {
    setHoveredTime(null);
    setHoveredPosition(null);
  };

  // Create path through hierarchy - NO INTERPOLATION, just horizontal lines
  const pathSegments: { x1: number; x2: number; y: number; color: string; position: string }[] = [];

  timeline.forEach((segment) => {
    const hierarchyLevel = POSITION_HIERARCHY[segment.position] || 50;
    const color = HIERARCHY_COLORS[hierarchyLevel] || '#FFD700';

    pathSegments.push({
      x1: timelinePaddingX + (segment.start / duration) * effectiveTimelineWidth,
      x2: timelinePaddingX + (segment.end / duration) * effectiveTimelineWidth,
      y: hierarchyLevel,
      color,
      position: segment.position
    });
  });

  return (
    <div className="w-full bg-black border-2 border-[#FFD700]/30 p-2 lg:p-4 mt-4 lg:mt-6">
      <h2 className="text-lg lg:text-xl font-display text-[#FFD700] mb-1 lg:mb-2">[POSITION TIMELINE]</h2>
      <p className="text-xs lg:text-sm text-[#FFD700]/60 mb-2 lg:mb-4 font-display">
        {isInverted 
          ? `Viewing from ${formatPosition(selectedFighterId || '').toUpperCase()}'s perspective`
          : `Viewing from ${formatPosition(baseFighterId).toUpperCase()}'s perspective`
        }
      </p>

      <div className="flex gap-2 lg:gap-4">
        {/* Left side - Compact hierarchy map */}
        <div className="w-20 lg:w-32 flex-shrink-0 bg-black border border-[#FFD700]/30 relative" style={{ height: '250px' }}>
          <div className="absolute inset-0 flex flex-col justify-between p-1 lg:p-2">
            {/* Dominant */}
            <div className="text-center">
              <div className="text-[8px] lg:text-xs font-display font-bold text-[#00ff88] mb-0.5">DOM</div>
              <div className="text-[6px] lg:text-[8px] text-[#00ff88]/70 space-y-0.5">
                <div>Mount</div>
                <div>Back</div>
              </div>
            </div>

            {/* Advantageous */}
            <div className="text-center">
              <div className="text-[8px] lg:text-xs font-display font-bold text-[#FFD700] mb-0.5">ADV</div>
              <div className="text-[6px] lg:text-[8px] text-[#FFD700]/70 space-y-0.5">
                <div>Side</div>
                <div>Knee</div>
                <div>Half</div>
              </div>
            </div>

            {/* Neutral */}
            <div className="text-center">
              <div className="text-[8px] lg:text-xs font-display font-bold text-white mb-0.5">NEU</div>
              <div className="text-[6px] lg:text-[8px] text-white/70 space-y-0.5">
                <div>Guard</div>
                <div>Stand</div>
              </div>
            </div>

            {/* Defensive */}
            <div className="text-center">
              <div className="text-[8px] lg:text-xs font-display font-bold text-[#ff6b6b] mb-0.5">DEF</div>
              <div className="text-[6px] lg:text-[8px] text-[#ff6b6b]/70 space-y-0.5">
                <div>Bottom</div>
                <div>Half</div>
              </div>
            </div>

            {/* Critical */}
            <div className="text-center">
              <div className="text-[8px] lg:text-xs font-display font-bold text-[#ff0000] mb-0.5">CRI</div>
              <div className="text-[6px] lg:text-[8px] text-[#ff0000]/70 space-y-0.5">
                <div>Mounted</div>
                <div>Back</div>
              </div>
            </div>
          </div>

          {/* Horizontal dividers */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {[20, 40, 60, 80].map(y => (
              <line
                key={y}
                x1="0%"
                y1={`${y}%`}
                x2="100%"
                y2={`${y}%`}
                stroke="#FFD700"
                strokeWidth="1"
                strokeDasharray="2,2"
                opacity="0.2"
              />
            ))}
          </svg>
        </div>

        {/* Right side - Timeline */}
        <div className="flex-1 flex flex-col">
          <div
            ref={timelineRef}
            className="relative w-full bg-black border border-[#FFD700]/30 cursor-pointer flex-1"
            onClick={handleTimelineClick}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
          >

            {/* Horizontal guide lines */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
              {[5, 25, 50, 75, 95].map(level => (
                <line
                  key={level}
                  x1="0%"
                  y1={`${level}%`}
                  x2="100%"
                  y2={`${level}%`}
                  stroke="#FFD700"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                  opacity="0.15"
                />
              ))}
            </svg>

            {/* Position path - horizontal lines only */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
            {/* Trend line of best fit - CSS-based responsive approach */}
            {(() => {
              // Create much smoother line with higher resolution and better smoothing
              const numPoints = 150; // Increased from 50
              const points: { x: number; y: number; time: number }[] = [];
              
              for (let i = 0; i < numPoints; i++) {
                const time = (i / (numPoints - 1)) * duration;
                const segment = timeline.find(seg => time >= seg.start && time <= seg.end);
                if (segment) {
                  const y = POSITION_HIERARCHY[segment.position] || 50;
                  const x = timelinePaddingX + (time / duration) * effectiveTimelineWidth;
                  points.push({ x, y, time });
                }
              }
              
              if (points.length < 2) return null;
              
              // Apply heavy smoothing to avoid sticking to position lines
              const currentFighterId = selectedFighterId || baseFighterId;

              const resetEvents = (submissions || [])
                .map(sub => ({ timestamp: sub.timestamp, fighter: sub.fighter }))
                .filter(
                  event =>
                    typeof event.timestamp === 'number' &&
                    event.timestamp >= 0 &&
                    event.timestamp <= duration
                )
                .sort((a, b) => a.timestamp - b.timestamp);

              const NEUTRAL_LEVEL = 50;
              const SAFE_TOP_LEVEL = 5;
              const SAFE_BOTTOM_LEVEL = 95;

              const splitIntoSegments = () => {
                if (points.length === 0) {
                  return {
                    segments: [] as Array<Array<{ x: number; y: number; time: number }>>,
                    dropLines: [] as Array<{ x: number; yStart: number; yEnd: number }>,
                  };
                }

                const segments: Array<Array<{ x: number; y: number; time: number }>> = [];
                const dropLines: Array<{ x: number; yStart: number; yEnd: number }> = [];

                let currentSegment: Array<{ x: number; y: number; time: number }> = [points[0]];
                segments.push(currentSegment);

                let resetIndex = 0;

                for (let i = 1; i < points.length; i++) {
                  const previousPoint = points[i - 1];
                  const point = points[i];

                  while (
                    resetIndex < resetEvents.length &&
                    resetEvents[resetIndex].timestamp > previousPoint.time &&
                    resetEvents[resetIndex].timestamp <= point.time
                  ) {
                    const lastPoint = currentSegment[currentSegment.length - 1];
                    const resetEvent = resetEvents[resetIndex];
                    const resetTime = resetEvent.timestamp;
                    const resetX = timelinePaddingX + (resetTime / duration) * effectiveTimelineWidth;

                    const fighterId = resetEvent.fighter;
                    const isSubmissionByViewingFighter = fighterId === currentFighterId;

                    dropLines.push({
                      x: resetX,
                      yStart: lastPoint ? lastPoint.y : NEUTRAL_LEVEL,
                      yEnd: isSubmissionByViewingFighter ? SAFE_TOP_LEVEL : SAFE_BOTTOM_LEVEL,
                    });

                    const neutralPoint = { x: resetX, y: NEUTRAL_LEVEL, time: resetTime };
                    currentSegment = [neutralPoint];
                    segments.push(currentSegment);

                    resetIndex += 1;
                  }

                  currentSegment.push(point);
                }

                return { segments, dropLines };
              };

              const smoothSegment = (segment: Array<{ x: number; y: number; time: number }>) => {
                if (segment.length === 0) return [];
                if (segment.length === 1) return [...segment];

                const windowSize = 8;
                const smoothed: Array<{ x: number; y: number; time: number }> = [];

                for (let i = 0; i < segment.length; i++) {
                  const start = Math.max(0, i - windowSize);
                  const end = Math.min(segment.length - 1, i + windowSize);
                  const window = segment.slice(start, end + 1);

                  let weightedSumX = 0;
                  let weightedSumY = 0;
                  let weightedSumTime = 0;
                  let totalWeight = 0;

                  window.forEach((point, idx) => {
                    const distanceFromCenter = Math.abs(idx - Math.floor(window.length / 2));
                    const weight = Math.max(0.1, 1 - distanceFromCenter / window.length);
                    weightedSumX += point.x * weight;
                    weightedSumY += point.y * weight;
                    weightedSumTime += point.time * weight;
                    totalWeight += weight;
                  });

                  smoothed.push({
                    x: weightedSumX / totalWeight,
                    y: weightedSumY / totalWeight,
                    time: weightedSumTime / totalWeight,
                  });
                }

                smoothed[0] = { ...segment[0] };
                smoothed[smoothed.length - 1] = { ...segment[segment.length - 1] };

                return smoothed;
              };

              const createLine = (
                startPoint: { x: number; y: number },
                endPoint: { x: number; y: number },
                key: string
              ) => {
                if (
                  Math.abs(startPoint.x - endPoint.x) < 0.0001 &&
                  Math.abs(startPoint.y - endPoint.y) < 0.0001
                ) {
                  return null;
                }

                const avgY = (startPoint.y + endPoint.y) / 2;
                const normalizedY = Math.max(0, Math.min(1, (avgY - 5) / 90));
                const red = Math.round(255 * normalizedY);
                const green = Math.round(255 * (1 - normalizedY));
                const blue = Math.round(100 * (1 - Math.abs(normalizedY - 0.5) * 2));
                const color = `rgba(${red}, ${green}, ${blue}, 0.7)`;

                return (
                  <line
                    key={key}
                    x1={`${startPoint.x}%`}
                    y1={`${startPoint.y}%`}
                    x2={`${endPoint.x}%`}
                    y2={`${endPoint.y}%`}
                    stroke={color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              };

              const { segments, dropLines } = splitIntoSegments();
              const lines: React.JSX.Element[] = [];

              segments.forEach((segment, segmentIndex) => {
                const smoothedSegment = smoothSegment(segment);
                if (smoothedSegment.length < 2) {
                  return;
                }

                for (let i = 1; i < smoothedSegment.length; i++) {
                  const startPoint = smoothedSegment[i - 1];
                  const endPoint = smoothedSegment[i];
                  const line = createLine(startPoint, endPoint, `trend-${segmentIndex}-${i}`);
                  if (line) {
                    lines.push(line);
                  }
                }
              });

              dropLines.forEach((drop, idx) => {
                const effectiveYEnd =
                  Math.abs(drop.yEnd - drop.yStart) < 0.0001
                    ? drop.yEnd > NEUTRAL_LEVEL
                      ? SAFE_BOTTOM_LEVEL
                      : SAFE_TOP_LEVEL
                    : drop.yEnd;

                lines.push(
                  <line
                    key={`drop-${idx}`}
                    x1={`${drop.x}%`}
                    y1={`${drop.yStart}%`}
                    x2={`${drop.x}%`}
                    y2={`${effectiveYEnd}%`}
                    stroke="#ffffff"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                );
              });

              return lines;
            })()}
              
              {pathSegments.map((segment, idx) => (
                <g key={idx}>
                  {/* Horizontal line for this position */}
                  <line
                    x1={`${segment.x1}%`}
                    y1={`${segment.y}%`}
                    x2={`${segment.x2}%`}
                    y2={`${segment.y}%`}
                    stroke={segment.color}
                    strokeWidth="6"
                    strokeLinecap="round"
                  />
                  {/* Start dot */}
                  <circle
                    cx={`${segment.x1}%`}
                    cy={`${segment.y}%`}
                    r="5"
                    fill={segment.color}
                    stroke="#000"
                    strokeWidth="2"
                  />
                  {/* End dot */}
                  <circle
                    cx={`${segment.x2}%`}
                    cy={`${segment.y}%`}
                    r="5"
                    fill={segment.color}
                    stroke="#000"
                    strokeWidth="2"
                  />
                </g>
              ))}
            </svg>

            {/* Selected Fighter Events - Above graph */}
            <div className="absolute -top-4 left-0 right-0 h-12 pointer-events-auto" style={{ zIndex: 3 }}>
              {/* Points Events */}
              {(() => {
                // Get selected fighter points events
                const selectedFighterPoints = pointsEvents.filter(pointsEvent => {
                const isSelectedFighter = selectedFighterId ? pointsEvent.fighter === selectedFighterId : pointsEvent.fighter === baseFighterId;
                  return isSelectedFighter;
                });
                
                // Apply collision detection
                const adjustedPoints = adjustPositionsForCollision(selectedFighterPoints, duration);
                
                return adjustedPoints.map((pointsEvent, idx) => {
                  const xPercent = timelinePaddingX + (pointsEvent.timestamp / duration) * effectiveTimelineWidth;
                
                return (
                    <button
                      key={`points-${idx}`}
                      onClick={() => onSeek(pointsEvent.timestamp)}
                      className="absolute transform -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${xPercent}%` }}
                      title={`${pointsEvent.title} at ${formatTime(pointsEvent.timestamp)}`}
                    >
                      <div className="text-xs font-bold text-[#00ff88] hover:scale-110 transition-transform">
                          +{pointsEvent.points}
                      </div>
                    </button>
                  );
                });
              })()}
              
              {/* Submissions - positioned above the numbers */}
              {(() => {
                // Show submissions for the currently selected fighter (top area)
                const selectedFighterSubs = submissions.filter(sub => {
                  const isSelectedFighter = selectedFighterId ? sub.fighter === selectedFighterId : sub.fighter === baseFighterId;
                  return isSelectedFighter;
                });
                
                // Apply collision detection
                const adjustedSubs = adjustPositionsForCollision(selectedFighterSubs, duration);
                
                return adjustedSubs.map((sub, idx) => {
                  const xPercent = timelinePaddingX + (sub.timestamp / duration) * effectiveTimelineWidth;

                  return (
                    <button
                      key={`top-sub-${idx}`}
                      onClick={() => onSeek(sub.timestamp)}
                      className="absolute transform -translate-x-1/2"
                      style={{ left: `${xPercent}%`, top: '8px' }}
                      title={`Submission at ${formatTime(sub.timestamp)}`}
                    >
                      <div className="text-lg font-bold text-[#00ff88] hover:scale-110 transition-transform">
                        💀
                      </div>
                    </button>
                  );
                });
              })()}
            </div>

            {/* Opponent Events - Below graph */}
            <div className="absolute -bottom-16 left-0 right-0 h-12 pointer-events-auto" style={{ zIndex: 3 }}>
              {/* Points Events */}
              {(() => {
                // Get opponent points events
                const opponentPoints = pointsEvents.filter(pointsEvent => {
                  const isSelectedFighter = selectedFighterId ? pointsEvent.fighter === selectedFighterId : pointsEvent.fighter === baseFighterId;
                  return !isSelectedFighter;
                });
                
                // Apply collision detection
                const adjustedPoints = adjustPositionsForCollision(opponentPoints, duration);
                
                return adjustedPoints.map((pointsEvent, idx) => {
                  const xPercent = timelinePaddingX + (pointsEvent.timestamp / duration) * effectiveTimelineWidth;

                  return (
                    <button
                      key={`points-${idx}`}
                      onClick={() => onSeek(pointsEvent.timestamp)}
                      className="absolute transform -translate-x-1/2 -translate-y-1/2"
                      style={{ left: `${xPercent}%` }}
                      title={`${pointsEvent.title} at ${formatTime(pointsEvent.timestamp)}`}
                    >
                      <div className="text-xs font-bold text-[#ff6b6b] hover:scale-110 transition-transform">
                          +{pointsEvent.points}
                      </div>
                    </button>
                  );
                });
              })()}
              
              {/* Submissions - positioned below the numbers */}
              {(() => {
                // Show submissions for the opponent (non-selected fighter, bottom area)
                const opponentSubs = submissions.filter(sub => {
                  const isSelectedFighter = selectedFighterId ? sub.fighter === selectedFighterId : sub.fighter === baseFighterId;
                  return !isSelectedFighter;
                });
                
                // Apply collision detection
                const adjustedSubs = adjustPositionsForCollision(opponentSubs, duration);
                
                return adjustedSubs.map((sub, idx) => {
                const xPercent = timelinePaddingX + (sub.timestamp / duration) * effectiveTimelineWidth;

                return (
                    <button
                      key={`bottom-sub-${idx}`}
                      onClick={() => onSeek(sub.timestamp)}
                      className="absolute transform -translate-x-1/2"
                      style={{ left: `${xPercent}%`, bottom: '8px' }}
                      title={`Submission at ${formatTime(sub.timestamp)}`}
                    >
                      <div className="text-lg font-bold text-[#ff6b6b] hover:scale-110 transition-transform">
                        💀
                      </div>
                    </button>
                  );
                });
              })()}
            </div>

            {/* Playhead */}
            <div
              className="absolute top-0 bottom-0 w-1 bg-white shadow-lg pointer-events-none z-10"
              style={{ left: `${timelinePaddingX + (currentTime / duration) * effectiveTimelineWidth}%` }}
            >
              <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent border-t-white"></div>
            </div>

            {/* Hover indicator */}
            {hoveredTime !== null && (
              <>
                <div
                  className="absolute top-0 bottom-0 w-px bg-gray-400 opacity-50 pointer-events-none"
                  style={{ left: `${timelinePaddingX + (hoveredTime / duration) * effectiveTimelineWidth}%`, zIndex: 3 }}
                />
                {hoveredPosition && (
                  <div
                    className="absolute bg-gray-700 text-white text-xs px-3 py-2 rounded shadow-lg pointer-events-none whitespace-nowrap z-20"
                    style={{
                      left: `${timelinePaddingX + (hoveredTime / duration) * effectiveTimelineWidth}%`,
                      top: `${POSITION_HIERARCHY[hoveredPosition.position] || 50}%`,
                      transform: 'translate(-50%, -150%)',
                    }}
                  >
                    <div className="font-semibold">{formatPosition(hoveredPosition.position)}</div>
                    <div className="text-gray-400">
                      {formatTime(hoveredPosition.start)} - {formatTime(hoveredPosition.end)}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Time markers - bottom left of timeline */}
          <div className="relative h-8 mt-2">
            {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
              const time = duration * fraction;
              const leftPercent = timelinePaddingX + fraction * effectiveTimelineWidth;
              return (
                <div
                  key={fraction}
                  className="absolute text-xs text-[#FFD700]/60 font-display"
                  style={{ left: `${leftPercent}%`, transform: 'translateX(-50%)' }}
                >
                  {formatTime(time)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}

// Export the trend line calculation function for reuse on athlete profile page
export { calculatePositionTrendLine };

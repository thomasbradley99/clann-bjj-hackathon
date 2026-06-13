'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { positionalHierarchy, hierarchyLevels, positionTypeColors, strategicPaths, submissionMap, type Position, type StrategicPath, type SubmissionData } from './data';

export default function TheoryPage() {
  const router = useRouter();
  const [isEmbed, setIsEmbed] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionData | null>(null);
  const [hoveredPosition, setHoveredPosition] = useState<string | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [scrollOffset, setScrollOffset] = useState({ x: 0, y: 0 });
  
  // Check for embed parameter on mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setIsEmbed(urlParams.get('embed') === 'true');
  }, []);

  // Layout positions by hierarchy level (Y-axis)
  const layoutPositions = positionalHierarchy.map((pos, idx) => {
    const level = hierarchyLevels[pos.level];
    const y = level.y;

    // Spread positions horizontally at each level
    const positionsAtLevel = positionalHierarchy.filter(p => p.level === pos.level);
    const indexAtLevel = positionsAtLevel.indexOf(pos);
    const totalAtLevel = positionsAtLevel.length;
    const spacing = 15;
    const x = 50 + (indexAtLevel - (totalAtLevel - 1) / 2) * spacing;

    // Use position type for color (top/bottom/standing)
    const color = positionTypeColors[pos.positionType];

    return {
      ...pos,
      x,
      y,
      color
    };
  });

  // Get transitions connected to hovered position
  const highlightedTransitions = hoveredPosition
    ? strategicPaths.filter(path => path.from === hoveredPosition)
    : [];

  const highlightedPositions = hoveredPosition
    ? [hoveredPosition, ...highlightedTransitions.map(t => t.to)]
    : [];

  // Drag handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({
      x: e.clientX - scrollOffset.x,
      y: e.clientY - scrollOffset.y
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const container = e.currentTarget as HTMLElement;
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    setScrollOffset({ x: newX, y: newY });
    container.scrollLeft = -newX;
    container.scrollTop = -newY;
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({
      x: touch.clientX - scrollOffset.x,
      y: touch.clientY - scrollOffset.y
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return;
    const touch = e.touches[0];
    const container = e.currentTarget as HTMLElement;
    const newX = touch.clientX - dragStart.x;
    const newY = touch.clientY - dragStart.y;
    setScrollOffset({ x: newX, y: newY });
    container.scrollLeft = -newX;
    container.scrollTop = -newY;
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const getCategoryColor = (level: string) => {
    switch (level) {
      case 'dominant':
        return 'bg-red-900 border-red-400 text-red-400';
      case 'advantageous':
        return 'bg-orange-900 border-orange-400 text-orange-400';
      case 'neutral':
        return 'bg-gray-900 border-white text-white';
      case 'defensive':
        return 'bg-blue-900 border-blue-400 text-blue-400';
      default:
        return 'bg-black border-[#FFD700] text-[#FFD700]';
    }
  };

  const getTransitionColor = (type: string) => {
    switch (type) {
      case 'advance':
      case 'improve':
      case 'escape':
        return '#00ff88'; // Green for improving position
      case 'maintain':
        return '#6699ff'; // Blue for maintaining
      default:
        return '#ffaa00'; // Orange for lateral
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#FFD700]">
      {/* Header - skip in embed mode */}
      {!isEmbed && (
        <header className="border-b border-[#FFD700]/30 sticky top-0 bg-black z-30">
          <div className="w-full px-4 sm:px-8 py-4">
            <div className="flex justify-between items-center">
              <button
                onClick={() => router.push('/dashboard')}
                className="px-4 py-2 border-2 border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] transition-colors font-display text-sm btn-bevel"
              >
                {'<'} DASHBOARD
              </button>
              <h1 className="font-display text-xl sm:text-2xl tracking-wider text-center">
                [BJJ POSITION HIERARCHY MAP]
              </h1>
              <div className="w-28"></div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={`w-full ${isEmbed ? 'px-2 py-2' : 'px-4 sm:px-8 py-6'}`}>
        {/* Legend - Position Types Only */}
        <div className="mb-4 border-2 border-[#FFD700]/50 p-3">
          <h3 className="font-display text-sm text-[#FFD700] mb-2 text-center">[POSITION TYPES]</h3>
          <div className="grid grid-cols-3 gap-2">
            <div className="p-2 border-2 border-red-400 text-red-400 bg-red-500/20 font-display text-xs text-center">
              🔴 TOP GAME
            </div>
            <div className="p-2 border-2 border-blue-400 text-blue-400 bg-blue-500/20 font-display text-xs text-center">
              🔵 BOTTOM GAME
            </div>
            <div className="p-2 border-2 border-white text-white bg-white/20 font-display text-xs text-center">
              ⚪ STANDING
            </div>
          </div>
        </div>

        {/* Interactive Map + Detail Panel in ONE container */}
        <div className="border-4 border-[#FFD700] bg-black vcr-inset p-2 sm:p-4 relative">
          {/* Floating Controls Inside Viewer */}
          <div className="absolute top-4 left-4 z-20 flex flex-col gap-2">
            {/* Zoom Controls */}
            <div className="flex items-center gap-1 bg-black/80 border-2 border-[#FFD700]/50 p-1">
              <button
                onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
                className="px-2 py-1 border border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] transition-colors font-display text-sm disabled:opacity-30"
                disabled={zoom <= 0.5}
              >
                [-]
              </button>
              <span className="font-display text-[#FFD700] text-xs min-w-[45px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom(Math.min(2, zoom + 0.25))}
                className="px-2 py-1 border border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] transition-colors font-display text-sm disabled:opacity-30"
                disabled={zoom >= 2}
              >
                [+]
              </button>
              <button
                onClick={() => setZoom(1)}
                className="px-2 py-1 border border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] transition-colors font-display text-xs"
              >
                RST
              </button>
            </div>
          </div>

          {/* Submissions Toggle - Centered at Top */}
          <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
            <button
              onClick={() => setShowSubmissions(!showSubmissions)}
              className={`px-6 py-3 border-2 transition-all font-display text-base ${
                showSubmissions
                  ? 'bg-purple-500/80 border-purple-400 text-purple-400 shadow-[0_0_15px_rgba(192,132,252,0.5)]'
                  : 'bg-black/80 border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700]/10'
              }`}
            >
              {showSubmissions ? '[SUBS: ON]' : '[SUBS: OFF]'}
            </button>
          </div>

          <div className="flex flex-col lg:flex-row gap-4 h-full">
            {/* Map Container - Takes up 2/3 on desktop */}
            <div
              className="flex-1 lg:w-2/3 overflow-auto select-none"
              style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <div
                className="relative w-full bg-black/50 origin-top-left transition-transform duration-300"
                style={{
                  minWidth: '100%',
                  minHeight: '700px',
                  height: '100%',
                  transform: `scale(${zoom})`,
                  transformOrigin: 'top left'
                }}
              >
                {/* Y-Axis Labels */}
                <div className="absolute left-2 top-[8%] font-display text-xs text-red-400">
                  [DOMINANT]
                </div>
                <div className="absolute left-2 top-[33%] font-display text-xs text-orange-400">
                  [ADVANTAGEOUS]
                </div>
                <div className="absolute left-2 top-[58%] font-display text-xs text-white">
                  [NEUTRAL]
                </div>
                <div className="absolute left-2 top-[83%] font-display text-xs text-blue-400">
                  [DEFENSIVE]
                </div>

                {/* Connection lines between positions */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
                  {strategicPaths.map((path, idx) => {
                    const fromPos = layoutPositions.find(p => p.position === path.from);
                    const toPos = layoutPositions.find(p => p.position === path.to);

                    if (!fromPos || !toPos) return null;

                    const isHighlighted = highlightedTransitions.some(t =>
                      t.from === path.from && t.to === path.to
                    );

                    return (
                      <line
                        key={`${path.from}-${path.to}-${idx}`}
                        x1={`${fromPos.x}%`}
                        y1={`${fromPos.y}%`}
                        x2={`${toPos.x}%`}
                        y2={`${toPos.y}%`}
                        stroke={isHighlighted ? '#ffff00' : getTransitionColor(path.type)}
                        strokeWidth={isHighlighted ? '3' : '1.5'}
                        strokeOpacity={isHighlighted ? '0.9' : '0.3'}
                      />
                    );
                  })}

                  {/* Submission connection lines - only show when toggle is ON */}
                  {showSubmissions && layoutPositions.map((pos) => {
                    const submissions = submissionMap[pos.position] || [];
                    if (submissions.length === 0) return null;

                    const angleStep = (Math.PI * 2) / submissions.length;
                    const radius = 6;
                    const startAngle = -Math.PI / 2;

                    return submissions.map((sub, subIdx) => {
                      const angle = startAngle + (angleStep * subIdx);
                      const subX = pos.x + Math.cos(angle) * radius;
                      const subY = pos.y + Math.sin(angle) * radius;

                      return (
                        <line
                          key={`${pos.position}-sub-line-${subIdx}`}
                          x1={`${pos.x}%`}
                          y1={`${pos.y}%`}
                          x2={`${subX}%`}
                          y2={`${subY}%`}
                          stroke="#a855f7"
                          strokeWidth="1.5"
                          strokeOpacity="0.4"
                          strokeDasharray="2,2"
                        />
                      );
                    });
                  })}
                </svg>

                {/* Position Nodes */}
                {layoutPositions.map((pos) => {
                  const isHovered = hoveredPosition === pos.position;
                  const isSelected = selectedPosition?.position === pos.position;
                  const submissions = submissionMap[pos.position] || [];
                  const isHighlighted = highlightedPositions.includes(pos.position);

                  // Create glow effect based on position type color
                  const glowIntensity = isHovered || isSelected ? '25px' : isHighlighted ? '15px' : '8px';
                  const glowOpacity = isHovered || isSelected ? '0.8' : isHighlighted ? '0.5' : '0.3';

                  return (
                    <button
                      key={pos.position}
                      className={`absolute font-display text-[0.65rem] sm:text-xs px-3 py-2 border-2 transition-all cursor-pointer ${getCategoryColor(
                        pos.level
                      )} ${isHovered || isSelected ? 'scale-125 z-20 font-bold' : isHighlighted ? 'scale-110 z-15' : 'hover:scale-110 hover:z-20'}`}
                      style={{
                        left: `${pos.x}%`,
                        top: `${pos.y}%`,
                        transform: 'translate(-50%, -50%)',
                        zIndex: isHovered || isSelected ? 20 : isHighlighted ? 15 : 10,
                        borderColor: pos.color,
                        color: pos.color,
                        boxShadow: `0 0 ${glowIntensity} rgba(${
                          pos.positionType === 'top' ? '255, 0, 0' :
                          pos.positionType === 'bottom' ? '0, 136, 255' :
                          '255, 255, 255'
                        }, ${glowOpacity})`,
                        textShadow: isHovered || isSelected ? `0 0 10px ${pos.color}` : 'none'
                      }}
                      onClick={() => setSelectedPosition(pos)}
                      onMouseEnter={() => setHoveredPosition(pos.position)}
                      onMouseLeave={() => setHoveredPosition(null)}
                    >
                      <div>{pos.position}</div>
                    </button>
                  );
                })}

                {/* Submission Nodes - only show when toggle is ON */}
                {showSubmissions && layoutPositions.map((pos) => {
                  const submissions = submissionMap[pos.position] || [];
                  if (submissions.length === 0) return null;

                  // Position submissions in a circle around the position
                  const angleStep = (Math.PI * 2) / submissions.length;
                  const radius = 6; // percentage units
                  const startAngle = -Math.PI / 2;

                  return submissions.map((sub, subIdx) => {
                    const angle = startAngle + (angleStep * subIdx);
                    const subX = pos.x + Math.cos(angle) * radius;
                    const subY = pos.y + Math.sin(angle) * radius;
                    const isSelected = selectedSubmission?.name === sub.name;

                    return (
                      <button
                        key={`${pos.position}-sub-${subIdx}`}
                        className={`absolute font-display text-[0.5rem] sm:text-[0.6rem] px-2 py-1 border-2 transition-all cursor-pointer bg-purple-900 border-purple-400 text-purple-200 whitespace-nowrap ${
                          isSelected ? 'scale-125 z-20 font-bold shadow-[0_0_20px_rgba(168,85,247,0.8)] bg-purple-800' : 'hover:scale-110 hover:z-20 hover:bg-purple-800'
                        }`}
                        style={{
                          left: `${subX}%`,
                          top: `${subY}%`,
                          transform: 'translate(-50%, -50%)',
                          zIndex: isSelected ? 20 : 10,
                          textShadow: '0 0 4px rgba(0,0,0,0.8)',
                        }}
                        onClick={() => {
                          setSelectedSubmission(sub);
                          setSelectedPosition(pos);
                        }}
                      >
                        {sub.name}
                      </button>
                    );
                  });
                })}
              </div>

              {/* Instructions */}
              <div className="mt-4 p-2 border-2 border-[#FFD700]/30 bg-black/50">
                <p className="font-display text-[#FFD700]/70 text-xs text-center">
                  [HIGHER = BETTER POSITION • CLICK FOR DETAILS • HOVER TO SEE TRANSITIONS]
                </p>
              </div>
            </div>

            {/* Detail Panel - Takes up 1/3 on desktop, inline on mobile */}
            <div className="lg:w-1/3 border-l-0 lg:border-l-4 border-t-4 lg:border-t-0 border-[#FFD700]/30 pl-0 lg:pl-4 pt-4 lg:pt-0">
            {!selectedPosition ? (
              <div className="bg-black/30 p-6 h-full flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                  <p className="font-display text-xl text-[#FFD700]/50 mb-3">[SELECT A POSITION]</p>
                  <p className="font-display text-xs text-[#FFD700]/30">
                    Click any position on the map to view details
                  </p>
                </div>
              </div>
            ) : (
              <div
                className={`p-4 h-full overflow-y-auto ${getCategoryColor(selectedPosition.level)}`}
                style={{ maxHeight: '800px' }}
              >
                {/* Header */}
                <div className="mb-4">
                  <h2 className="font-display text-xl sm:text-2xl mb-2">
                    [{selectedPosition.position.toUpperCase()}]
                  </h2>
                  <div className="flex gap-2 items-center flex-wrap">
                    <div
                      className={`inline-block px-2 py-1 border text-xs font-display ${getCategoryColor(
                        selectedPosition.level
                      )}`}
                    >
                      {selectedPosition.level.toUpperCase()}
                    </div>
                    <div
                      className="inline-block px-2 py-1 border-2 text-xs font-display"
                      style={{
                        borderColor: positionTypeColors[selectedPosition.positionType],
                        color: positionTypeColors[selectedPosition.positionType],
                      }}
                    >
                      {selectedPosition.positionType === 'top' && '🔴 TOP'}
                      {selectedPosition.positionType === 'bottom' && '🔵 BOTTOM'}
                      {selectedPosition.positionType === 'standing' && '⚪ STANDING'}
                    </div>
                    <div className="inline-block px-2 py-1 border-2 border-[#FFD700] text-[#FFD700] text-xs font-display">
                      {selectedPosition.score > 0 ? `+${selectedPosition.score}` : selectedPosition.score} PTS
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-4">
                  <h3 className="font-display text-sm mb-2 border-b pb-1 border-current/30">[DESCRIPTION]</h3>
                  <p className="text-xs opacity-90 leading-relaxed">{selectedPosition.description}</p>
                </div>

                {/* Strategy */}
                <div className="mb-4">
                  <h3 className="font-display text-sm mb-2 border-b pb-1 border-current/30">[STRATEGY]</h3>
                  <p className="text-xs opacity-80 italic">{selectedPosition.strategy}</p>
                </div>

                {/* Good Transitions */}
                <div className="mb-4">
                  <h3 className="font-display text-sm mb-2 border-b pb-1 border-green-400/30 text-green-400">[✓ BEST MOVES]</h3>
                  <div className="grid grid-cols-1 gap-1.5">
                    {strategicPaths
                      .filter(p => p.from === selectedPosition.position)
                      .map((path, idx) => {
                        const targetPos = layoutPositions.find(p => p.position === path.to);
                        return (
                          <button
                            key={idx}
                            onClick={() => {
                              const pos = positionalHierarchy.find(p => p.position === path.to);
                              if (pos) setSelectedPosition(pos);
                            }}
                            className="p-2 border text-left text-xs font-display transition-all hover:scale-105 bg-green-500/20 border-green-400 text-green-400"
                          >
                            → {path.transitionName}
                          </button>
                        );
                      })}
                  </div>
                </div>

                {/* Bad Transitions */}
                {selectedPosition.badTransitions.length > 0 && (
                  <div className="mb-4">
                    <h3 className="font-display text-sm mb-2 border-b pb-1 border-red-400/30 text-red-400">[✗ AVOID]</h3>
                    <div className="text-xs text-red-400 opacity-80">
                      {selectedPosition.badTransitions.join(' • ')}
                    </div>
                  </div>
                )}

                {/* Selected Submission Highlight */}
                {selectedSubmission && (
                  <div className="mb-4 p-4 border-2 border-purple-400 bg-purple-900/30">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-display text-sm text-purple-400">
                        [⚡ SELECTED SUBMISSION]
                      </h3>
                      <button
                        onClick={() => setSelectedSubmission(null)}
                        className="text-purple-400 hover:text-purple-300 font-display text-xs"
                      >
                        [X]
                      </button>
                    </div>
                    <div className="text-base font-display text-purple-300 mb-2">
                      {selectedSubmission.name}
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-[0.6rem] font-display text-purple-400/70">
                      <div>DIFFICULTY: {selectedSubmission.difficulty.toUpperCase()}</div>
                      <div>SUCCESS: {selectedSubmission.successRate.toUpperCase()}</div>
                      <div>SPEED: {selectedSubmission.time.toUpperCase()}</div>
                    </div>
                    {selectedSubmission.videoUrl && (
                      <a
                        href={selectedSubmission.videoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 block px-3 py-2 border border-purple-400 text-purple-400 hover:bg-purple-500/20 transition-colors font-display text-xs text-center"
                      >
                        ▶ WATCH TUTORIAL
                      </a>
                    )}
                  </div>
                )}

                {/* Available Submissions */}
                {submissionMap[selectedPosition.position]?.length > 0 && (
                  <div>
                    <h3 className="font-display text-sm mb-2 border-b pb-1 border-purple-400/30 text-purple-400">
                      [⚡ ALL SUBMISSIONS]
                    </h3>
                    <div className="grid grid-cols-1 gap-1.5">
                      {submissionMap[selectedPosition.position].map((sub, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedSubmission(sub)}
                          className={`p-2 border text-left text-xs font-display transition-all hover:scale-105 ${
                            selectedSubmission?.name === sub.name
                              ? 'bg-purple-500/40 border-purple-300 text-purple-300 shadow-[0_0_10px_rgba(168,85,247,0.5)]'
                              : 'bg-purple-500/20 border-purple-400 text-purple-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{sub.name}</span>
                            {sub.videoUrl && <span className="opacity-50">▶</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

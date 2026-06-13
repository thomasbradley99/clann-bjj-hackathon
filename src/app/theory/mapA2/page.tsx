'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/api-client';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';
import { positionalHierarchy, hierarchyLevels, positionTypeColors, strategicPaths, submissionMap, type Position, type StrategicPath, type SubmissionData } from './data';

interface User {
  name: string;
  email: string;
  belt_rank?: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
}

export default function TheoryMapA2() {
  const router = useRouter();
  const [isEmbed, setIsEmbed] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionData | null>(null);
  const [hoveredPosition, setHoveredPosition] = useState<string | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [scrollOffset, setScrollOffset] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const embedded = urlParams.get('embed') === 'true';
    setIsEmbed(embedded);
    
    // Send height to parent iframe when embedded
    if (embedded && typeof window !== 'undefined' && window.parent !== window) {
      const sendHeight = () => {
        // Get the actual content height with extra padding to prevent scrollbars
        const height = Math.max(
          document.body.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.clientHeight,
          document.documentElement.scrollHeight,
          document.documentElement.offsetHeight
        ) + 100; // Add 100px extra padding to prevent any scrollbars
        window.parent.postMessage({ type: 'resize', height }, '*');
      };
      
      // Wait for all images and videos to load before calculating height
      const waitForContent = () => {
        const images = document.querySelectorAll('img');
        const videos = document.querySelectorAll('video');
        let loadedCount = 0;
        const totalMedia = images.length + videos.length;
        
        if (totalMedia === 0) {
          // No media, send height immediately
          setTimeout(sendHeight, 100);
          return;
        }
        
        const checkComplete = () => {
          loadedCount++;
          if (loadedCount === totalMedia) {
            // All media loaded, wait a bit more for layout to settle
            setTimeout(sendHeight, 200);
            setTimeout(sendHeight, 500);
            setTimeout(sendHeight, 1000);
          }
        };
        
        images.forEach(img => {
          if (img.complete) {
            checkComplete();
          } else {
            img.addEventListener('load', checkComplete);
            img.addEventListener('error', checkComplete);
          }
        });
        
        videos.forEach(video => {
          if (video.readyState >= 2) {
            checkComplete();
          } else {
            video.addEventListener('loadeddata', checkComplete);
            video.addEventListener('error', checkComplete);
          }
        });
      };
      
      // Use ResizeObserver to detect content size changes
      const resizeObserver = new ResizeObserver(() => {
        setTimeout(sendHeight, 100);
      });
      resizeObserver.observe(document.body);
      
      // Send height on load and when content changes
      setTimeout(waitForContent, 100);
      setTimeout(sendHeight, 2000); // Fallback after 2 seconds
      setTimeout(sendHeight, 3000); // Another fallback after 3 seconds
      
      window.addEventListener('resize', sendHeight);
      const observer = new MutationObserver(() => {
        setTimeout(sendHeight, 100);
      });
      observer.observe(document.body, { childList: true, subtree: true, attributes: true });
      
      return () => {
        window.removeEventListener('resize', sendHeight);
        observer.disconnect();
        resizeObserver.disconnect();
      };
    }
    
    // Load user data
    if (!urlParams.get('embed')) {
      loadUserData();
    }
  }, []);

  const loadUserData = async () => {
    try {
      const userData = await auth.me();
      setUser(userData.user);
    } catch (error) {
      console.error('Failed to load user data:', error);
    }
  };

  // Get border and text color based on dominance level (not position type)
  const getLevelColor = (level: string) => {
    switch (level) {
      case 'dominant':
        return '#22c55e'; // Green
      case 'advantageous':
        return '#84cc16'; // Lime green
      case 'neutral':
        return '#eab308'; // Yellow
      case 'defensive':
        return '#f97316'; // Orange
      case 'critical':
        return '#ef4444'; // Red
      default:
        return '#FFD700';
    }
  };

  // Convert hex color to rgba for box shadow
  const hexToRgba = (hex: string, opacity: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
  };

  // Layout positions - SYMMETRICAL with mirror pairs stacked vertically
  const layoutPositions = positionalHierarchy.map((pos, idx) => {
    const level = hierarchyLevels[pos.level];
    let y = level.y;
    const color = getLevelColor(pos.level); // Use dominance-based color instead of position type

    // Group unique position "families" (ignoring (Top) and (Bottom) suffixes)
    const baseName = pos.position.replace(/ \((Top|Bottom)\)/, '');

    // Get all positions at this level
    const positionsAtLevel = positionalHierarchy.filter(p => p.level === pos.level);

    // Group by base name to find mirror pairs
    const uniqueBaseNames = Array.from(new Set(
      positionsAtLevel.map(p => p.position.replace(/ \((Top|Bottom)\)/, ''))
    ));

    // Special handling for neutral level: center "Standing" with 4 boxes on each side
    let sortedBaseNames = [...uniqueBaseNames];
    if (pos.level === 'neutral' && uniqueBaseNames.includes('Standing')) {
      // Sort so Standing is in the middle (5th position)
      const standingIndex = sortedBaseNames.indexOf('Standing');
      const otherNames = sortedBaseNames.filter(name => name !== 'Standing');
      // Sort other names alphabetically
      otherNames.sort();
      // Place Standing in the middle (index 4 if 9 total, or center)
      const centerIndex = Math.floor(otherNames.length / 2);
      sortedBaseNames = [
        ...otherNames.slice(0, centerIndex),
        'Standing',
        ...otherNames.slice(centerIndex)
      ];
    }

    // Find the index of this position's base name in the sorted list
    const baseIndex = sortedBaseNames.indexOf(baseName);
    const totalUnique = sortedBaseNames.length;

    // Calculate X position based on base name (so mirrors share same X)
    // Symmetrical spacing - centered with equal margins, accounting for Y-axis sidebar
    const sidebarWidth = 8; // Y-axis takes ~8% of width
    const totalWidth = 100 - sidebarWidth - 8; // Increased right margin for more space
    const spacing = totalUnique > 1 ? totalWidth / (totalUnique + 1.5) : 0; // Increased spacing between boxes
    // Center positions with equal spacing on both sides, starting after sidebar
    const x = sidebarWidth + 4 + (baseIndex + 1) * spacing; // Increased left margin

    // Offset Y for Top/Bottom pairs - Symmetrical offset from center line
    // Ensure perfect vertical symmetry around the 50% neutral line
    if (pos.position.includes('(Top)')) {
      y = y - 3; // Move TOP positions up 3% (reduced for better visibility)
    } else if (pos.position.includes('(Bottom)')) {
      y = y + 3; // Move BOTTOM positions down 3% (reduced for better visibility)
    }

    return {
      ...pos,
      x,
      y,
      color
    };
  });

  // Get transitions connected to hovered position
  const highlightedTransitions = hoveredPosition
    ? strategicPaths.filter(path => path.from === hoveredPosition || path.to === hoveredPosition)
    : [];

  const highlightedPositions = hoveredPosition
    ? [
        hoveredPosition,
        ...highlightedTransitions.map(t => t.from),
        ...highlightedTransitions.map(t => t.to)
      ]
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
    if (e.touches.length === 1) {
      // Single touch for dragging
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({
        x: touch.clientX - scrollOffset.x,
        y: touch.clientY - scrollOffset.y
      });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      // Single touch drag
      const touch = e.touches[0];
      const container = e.currentTarget as HTMLElement;
      const newX = touch.clientX - dragStart.x;
      const newY = touch.clientY - dragStart.y;
      setScrollOffset({ x: newX, y: newY });
      container.scrollLeft = -newX;
      container.scrollTop = -newY;
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  const getCategoryColor = (level: string) => {
    switch (level) {
      case 'dominant':
        return 'bg-green-900 border-green-500 text-green-400'; // Dark green at top
      case 'advantageous':
        return 'bg-lime-800 border-lime-400 text-lime-300'; // Lime green
      case 'neutral':
        return 'bg-yellow-700 border-yellow-400 text-yellow-300'; // Yellow in middle
      case 'defensive':
        return 'bg-orange-800 border-orange-400 text-orange-300'; // Orange
      case 'critical':
        return 'bg-red-900 border-red-400 text-red-400'; // Red at bottom
      default:
        return 'bg-black border-[#FFD700] text-[#FFD700]';
    }
  };

  const getTransitionColor = (type: string) => {
    switch (type) {
      case 'advance':
      case 'improve':
        return '#00ff88'; // Green for improving
      case 'escape':
        return '#00ddff'; // Cyan for escapes
      case 'maintain':
        return '#6699ff'; // Blue for maintaining
      default:
        return '#ffaa00'; // Orange for lateral
    }
  };

  return (
    <div className="h-screen bg-black text-[#FFD700] flex overflow-hidden">
      {!isEmbed && (
        <Sidebar user={user} />
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        <div className={`flex-1 ${isEmbed ? 'overflow-hidden' : 'overflow-y-auto'} pt-16 lg:pt-0 pb-16 lg:pb-0`}>
      {/* Header */}
      {!isEmbed && (
        <header className="border-b border-[#FFD700]/30 sticky top-0 md:top-auto bg-black z-30">
          <div className="w-full px-2 py-2">
            <div className="flex justify-between items-center">
              <div className="flex-1 text-center">
                <h1 className="font-display text-sm tracking-wider">
                  BJJ Position Map
                </h1>
              </div>
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={`w-full h-screen ${isEmbed ? 'px-2 py-2' : 'px-2 py-2'}`}>
        {/* Interactive Map + Detail Panel */}
        <div className="border-4 border-black bg-black vcr-inset p-1 relative h-full" style={{ height: 'calc(100vh - 60px)' }}>

          {/* Submissions Toggle - Top Right */}
          <div className="absolute top-2 right-2 sm:top-4 sm:right-4 z-20">
            <button
              onClick={() => setShowSubmissions(!showSubmissions)}
              className={`px-3 py-2 sm:px-6 sm:py-3 border-2 transition-all font-display text-xs sm:text-base touch-manipulation ${
                showSubmissions
                  ? 'bg-purple-500/80 border-purple-400 text-purple-400 shadow-[0_0_15px_rgba(192,132,252,0.5)]'
                  : 'bg-black/80 border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700]/10 active:bg-[#FFD700]/20'
              }`}
            >
              <span className="hidden sm:inline">{showSubmissions ? 'Hide Submissions' : 'Show Submissions'}</span>
              <span className="sm:hidden">{showSubmissions ? 'Hide' : 'Subs'}</span>
            </button>
          </div>

          <div className="flex flex-col gap-4 h-full">
            {/* Map Container */}
            <div
              className="flex-1 overflow-hidden select-none"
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
                className="relative w-full h-full bg-black/50 transition-transform duration-300"
                style={{
                  width: '100%',
                  height: '100%',
                  paddingLeft: 'clamp(60px, 8vw, 120px)', // Responsive padding for Y-axis scale
                  paddingRight: 'clamp(40px, 6vw, 100px)', // Responsive padding for submissions
                  paddingTop: 'clamp(40px, 4vw, 60px)', // Responsive top padding
                  paddingBottom: 'clamp(40px, 4vw, 60px)', // Responsive bottom padding
                }}
              >
                {/* Y-Axis Scale - Left side with hierarchy levels - ENLARGED */}
                <svg className="absolute left-0 top-0 w-20 sm:w-24 md:w-32 h-full pointer-events-none" style={{ zIndex: 2 }}>
                  {/* Y-Axis line */}
                  <line
                    x1="100"
                    y1="0%"
                    x2="100"
                    y2="100%"
                    stroke="#FFD700"
                    strokeWidth="4"
                    strokeOpacity="0.8"
                  />
                  
                  {/* Dominant marker - DARK GREEN at top */}
                  <line
                    x1="80"
                    y1="5%"
                    x2="100"
                    y2="5%"
                    stroke="#166534"
                    strokeWidth="5"
                  />
                  <text x="70" y="5%" fill="#22c55e" fontSize="16" textAnchor="end" dominantBaseline="middle" className="font-display font-bold">
                    Dominant
                  </text>
                  
                  {/* Advantageous marker - LIME GREEN */}
                  <line
                    x1="85"
                    y1="25%"
                    x2="100"
                    y2="25%"
                    stroke="#84cc16"
                    strokeWidth="4"
                  />
                  <text x="70" y="25%" fill="#84cc16" fontSize="14" textAnchor="end" dominantBaseline="middle" className="font-display">
                    Advantageous
                  </text>
                  
                  {/* Neutral marker - YELLOW in middle */}
                  <line
                    x1="70"
                    y1="50%"
                    x2="100"
                    y2="50%"
                    stroke="#eab308"
                    strokeWidth="4"
                  />
                  <text x="60" y="50%" fill="#eab308" fontSize="16" textAnchor="end" dominantBaseline="middle" className="font-display font-bold">
                    Neutral
                  </text>
                  
                  {/* Defensive marker - ORANGE */}
                  <line
                    x1="85"
                    y1="75%"
                    x2="100"
                    y2="75%"
                    stroke="#f97316"
                    strokeWidth="4"
                  />
                  <text x="70" y="75%" fill="#f97316" fontSize="14" textAnchor="end" dominantBaseline="middle" className="font-display">
                    Defensive
                  </text>
                  
                  {/* Critical marker - RED at bottom */}
                  <line
                    x1="80"
                    y1="95%"
                    x2="100"
                    y2="95%"
                    stroke="#dc2626"
                    strokeWidth="5"
                  />
                  <text x="70" y="95%" fill="#ef4444" fontSize="16" textAnchor="end" dominantBaseline="middle" className="font-display font-bold">
                    Critical
                  </text>
                </svg>

                {/* Horizontal symmetry line - clean and minimal */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 0 }}>
                  <line
                    x1="0%"
                    y1="50%"
                    x2="100%"
                    y2="50%"
                    stroke="#FFD700"
                    strokeWidth="1"
                    strokeDasharray="8,4"
                    strokeOpacity="0.4"
                  />
                </svg>

                {/* Connection lines between positions */}
                <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1 }}>
                  {strategicPaths.map((path, idx) => {
                    const fromPos = layoutPositions.find(p => p.position === path.from);
                    const toPos = layoutPositions.find(p => p.position === path.to);

                    if (!fromPos || !toPos) return null;

                    const isHighlighted = highlightedTransitions.some(t =>
                      (t.from === path.from && t.to === path.to) ||
                      (t.from === path.to && t.to === path.from)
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

                  {/* Submission connection lines */}
                  {showSubmissions && layoutPositions.map((pos) => {
                    const submissions = submissionMap[pos.position] || [];
                    if (submissions.length === 0) return null;

                    const angleStep = (Math.PI * 2) / submissions.length;
                    const radius = 6;
                    const startAngle = -Math.PI / 2;

                    return submissions.map((sub, subIdx) => {
                      const angle = startAngle + (angleStep * subIdx);
                      let subX = pos.x + Math.cos(angle) * radius;
                      let subY = pos.y + Math.sin(angle) * radius;
                      
                      // Clamp submission line endpoints to stay within visible bounds
                      subY = Math.max(5, Math.min(95, subY));
                      subX = Math.max(8, Math.min(92, subX));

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

                  const glowIntensity = isHovered || isSelected ? '25px' : isHighlighted ? '15px' : '8px';
                  const glowOpacity = isHovered || isSelected ? 0.8 : isHighlighted ? 0.5 : 0.3;

                  return (
                    <button
                      key={pos.position}
                      className={`absolute font-display text-xs md:text-sm px-3 py-2.5 transition-all cursor-pointer font-black tracking-tight ${getCategoryColor(
                        pos.level
                      )} ${isHovered || isSelected ? 'scale-110 z-20' : isHighlighted ? 'scale-105 z-15' : 'hover:scale-105 hover:z-20'}`}
                      style={{
                        left: `${pos.x}%`,
                        top: `${pos.y}%`,
                        transform: 'translate(-50%, -50%)',
                        width: '180px', // Fixed width for all boxes - same horizontal size (increased for visibility)
                        minWidth: '180px',
                        maxWidth: '180px',
                        textAlign: 'center',
                        zIndex: isHovered || isSelected ? 20 : isHighlighted ? 15 : 10,
                        borderWidth: '3px',
                        borderColor: pos.color,
                        color: pos.color,
                        whiteSpace: 'normal',
                        wordWrap: 'break-word',
                        lineHeight: '1.2',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: `${pos.level === 'dominant' ? 'rgba(20, 83, 45, 0.95)' : // Dark green
                          pos.level === 'advantageous' ? 'rgba(101, 163, 13, 0.95)' : // Lime green
                          pos.level === 'neutral' ? 'rgba(161, 98, 7, 0.95)' : // Yellow
                          pos.level === 'defensive' ? 'rgba(154, 52, 18, 0.95)' : // Orange
                          'rgba(127, 29, 29, 0.95)'}`, // Red
                        boxShadow: `0 0 ${glowIntensity} ${hexToRgba(pos.color, glowOpacity)}, 0 2px 8px rgba(0,0,0,0.8)`,
                        textShadow: `0 1px 3px rgba(0,0,0,0.9), 0 0 2px ${pos.color}`
                      }}
                      onClick={() => setSelectedPosition(pos)}
                      onMouseEnter={() => setHoveredPosition(pos.position)}
                      onMouseLeave={() => setHoveredPosition(null)}
                    >
                      <div>{pos.position}</div>
                    </button>
                  );
                })}

                {/* Submission Nodes */}
                {showSubmissions && layoutPositions.map((pos) => {
                  const submissions = submissionMap[pos.position] || [];
                  if (submissions.length === 0) return null;

                  const angleStep = (Math.PI * 2) / submissions.length;
                  const radius = 6;
                  const startAngle = -Math.PI / 2;

                  return submissions.map((sub, subIdx) => {
                    const angle = startAngle + (angleStep * subIdx);
                    let subX = pos.x + Math.cos(angle) * radius;
                    let subY = pos.y + Math.sin(angle) * radius;
                    
                    // Clamp submissions to stay within visible bounds (accounting for padding)
                    // Top padding is ~100px, so clamp to at least 5% from top to prevent cropping
                    // Bottom padding is ~100px, so clamp to at most 95% from top
                    // Left/right bounds: keep within 8% to 92% horizontally (accounting for sidebar)
                    subY = Math.max(5, Math.min(95, subY));
                    subX = Math.max(8, Math.min(92, subX));
                    
                    const isSelected = selectedSubmission?.name === sub.name;

                    return (
                      <button
                        key={`${pos.position}-sub-${subIdx}`}
                        className={`absolute font-display text-sm md:text-sm px-3 py-2.5 transition-all cursor-pointer bg-purple-900/95 border-purple-300 text-purple-100 whitespace-nowrap font-bold ${
                          isSelected ? 'scale-125 z-20 shadow-[0_0_20px_rgba(168,85,247,0.8)] bg-purple-700' : 'hover:scale-110 hover:z-20 hover:bg-purple-700'
                        }`}
                        style={{
                          left: `${subX}%`,
                          top: `${subY}%`,
                          transform: 'translate(-50%, -50%)',
                          zIndex: isSelected ? 20 : 10,
                          borderWidth: '2px',
                          textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 2px rgba(168,85,247,0.8)',
                          boxShadow: '0 2px 8px rgba(0,0,0,0.8)',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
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

            </div>

            {/* Popup Modal for Position Details */}
            {(selectedPosition || selectedSubmission) && (
              <div 
                className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                onClick={() => {
                  setSelectedPosition(null);
                  setSelectedSubmission(null);
                }}
              >
                <div 
                  className={`max-w-2xl w-full max-h-[90vh] overflow-y-auto border-4 border-[#FFD700] bg-black p-4 sm:p-6 ${
                    selectedSubmission ? 'bg-purple-900/40 border-purple-400' : getCategoryColor(selectedPosition?.level || 'neutral')
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  {selectedSubmission ? (
                    <>
                {/* Submission Detail Header */}
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg sm:text-2xl text-purple-300">
                    {selectedSubmission.name}
                  </h2>
                  <button
                          onClick={() => {
                            setSelectedSubmission(null);
                            setSelectedPosition(null);
                          }}
                          className="text-purple-400 hover:text-purple-300 font-display text-base sm:text-lg px-3 py-2 sm:py-1 border-2 border-purple-400 hover:bg-purple-800 transition-all touch-manipulation min-w-[44px] min-h-[44px]"
                  >
                    [X]
                  </button>
                </div>

                {/* From Position */}
                {selectedPosition && (
                  <div className="mb-4 p-3 border-2 border-purple-400/50 bg-purple-900/30">
                    <h3 className="font-display text-xs text-purple-400/70 mb-1">From Position</h3>
                    <div className="font-display text-sm text-purple-300">{selectedPosition.position}</div>
                  </div>
                )}

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-4">
                  <div className="p-2 sm:p-3 border-2 border-purple-400 bg-purple-900/30 text-center">
                    <div className="font-display text-xs text-purple-400/70 mb-1">Difficulty</div>
                    <div className="font-display text-xs sm:text-sm text-purple-300">{selectedSubmission.difficulty.charAt(0).toUpperCase() + selectedSubmission.difficulty.slice(1)}</div>
                  </div>
                  <div className="p-2 sm:p-3 border-2 border-purple-400 bg-purple-900/30 text-center">
                    <div className="font-display text-xs text-purple-400/70 mb-1">Success Rate</div>
                    <div className="font-display text-sm text-purple-300">{selectedSubmission.successRate.charAt(0).toUpperCase() + selectedSubmission.successRate.slice(1)}</div>
                  </div>
                  <div className="p-3 border-2 border-purple-400 bg-purple-900/30 text-center">
                    <div className="font-display text-xs text-purple-400/70 mb-1">Speed</div>
                    <div className="font-display text-sm text-purple-300">{selectedSubmission.time.charAt(0).toUpperCase() + selectedSubmission.time.slice(1)}</div>
                  </div>
                </div>

                {/* Video Tutorial Button */}
                {selectedSubmission.videoUrl && (
                  <a
                    href={selectedSubmission.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block px-4 py-3 border-2 border-purple-400 text-purple-300 hover:bg-purple-500/30 transition-colors font-display text-base text-center mb-4 bg-purple-900/30"
                  >
                    Watch Tutorial
                  </a>
                )}

                {/* Back to Position Button */}
                {selectedPosition && (
                  <button
                    onClick={() => setSelectedSubmission(null)}
                    className="w-full px-4 py-3 border-2 border-purple-400/50 text-purple-400 hover:border-purple-400 hover:bg-purple-900/20 transition-all font-display text-sm text-center"
                  >
                    Back to {selectedPosition.position}
                  </button>
                )}
                    </>
            ) : selectedPosition ? (
                    <>
                      {/* Close Button */}
                      <div className="flex justify-end mb-4">
                        <button
                          onClick={() => {
                            setSelectedPosition(null);
                            setSelectedSubmission(null);
                          }}
                          className="text-[#FFD700] hover:text-[#FFD700]/70 font-display text-lg px-3 py-1 border-2 border-[#FFD700] hover:bg-[#FFD700]/10 transition-all"
                        >
                          Close
                        </button>
                      </div>

                {/* Header */}
                <div className="mb-4">
                  <h2 className="font-display text-xl sm:text-2xl mb-2">
                    {selectedPosition.position}
                  </h2>
                  <div className="flex gap-2 items-center flex-wrap">
                    <div
                      className={`inline-block px-2 py-1 border text-xs font-display ${getCategoryColor(
                        selectedPosition.level
                      )}`}
                    >
                      {selectedPosition.level.charAt(0).toUpperCase() + selectedPosition.level.slice(1)}
                    </div>
                    <div
                      className="inline-block px-2 py-1 border-2 text-xs font-display"
                      style={{
                        borderColor: getLevelColor(selectedPosition.level),
                        color: getLevelColor(selectedPosition.level),
                      }}
                    >
                      {selectedPosition.positionType === 'top' && 'Top'}
                      {selectedPosition.positionType === 'bottom' && 'Bottom'}
                      {selectedPosition.positionType === 'standing' && 'Standing'}
                    </div>
                    <div className="inline-block px-2 py-1 border-2 border-[#FFD700] text-[#FFD700] text-xs font-display">
                      {selectedPosition.score > 0 ? `+${selectedPosition.score}` : selectedPosition.score} Points
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="mb-4">
                  <h3 className="font-display text-sm mb-2 border-b pb-1 border-current/30">Description</h3>
                  <p className="text-xs opacity-90 leading-relaxed">{selectedPosition.description}</p>
                </div>

                {/* Strategy */}
                <div className="mb-4">
                  <h3 className="font-display text-sm mb-2 border-b pb-1 border-current/30">Strategy</h3>
                  <p className="text-xs opacity-80 italic">{selectedPosition.strategy}</p>
                </div>

                {/* Mirror Position Link */}
                {selectedPosition.mirrorPosition && (
                  <div className="mb-4 p-3 border-2 border-[#FFD700]/50 bg-[#FFD700]/10">
                    <h3 className="font-display text-xs mb-1 text-[#FFD700]">Mirror Position</h3>
                    <button
                      onClick={() => {
                        const mirror = positionalHierarchy.find(p => p.position === selectedPosition.mirrorPosition);
                        if (mirror) setSelectedPosition(mirror);
                      }}
                      className="font-display text-sm text-[#FFD700] hover:underline"
                    >
                      → {selectedPosition.mirrorPosition}
                    </button>
                    <p className="text-xs text-[#FFD700]/60 mt-1">
                      (What your opponent experiences)
                    </p>
                  </div>
                )}

                {/* Good Transitions */}
                {selectedPosition.goodTransitions.length > 0 && (
                  <div className="mb-4">
                    <h3 className="font-display text-sm mb-2 border-b pb-1 border-green-400/30 text-green-400">
                      {selectedPosition.level === 'critical' || selectedPosition.level === 'defensive' ? 'Escapes' : 'Best Moves'}
                    </h3>
                    <div className="grid grid-cols-1 gap-1.5">
                      {strategicPaths
                        .filter(p => p.from === selectedPosition.position)
                        .map((path, idx) => (
                          <button
                            key={idx}
                            onClick={() => {
                              const pos = positionalHierarchy.find(p => p.position === path.to);
                              if (pos) setSelectedPosition(pos);
                            }}
                            className="p-2 border text-left text-xs font-display transition-all hover:scale-105 bg-green-500/20 border-green-400 text-green-400"
                          >
                            → {path.transitionName} ({path.type})
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Submissions */}
                {submissionMap[selectedPosition.position]?.length > 0 && (
                  <div className="mb-4">
                    <h3 className="font-display text-sm mb-2 border-b pb-1 border-purple-400/30 text-purple-400">
                      Submissions
                    </h3>
                    <div className="grid grid-cols-1 gap-1.5">
                      {submissionMap[selectedPosition.position].map((sub, idx) => (
                        <button
                          key={idx}
                          onClick={() => setSelectedSubmission(sub)}
                          className="p-2 border text-left text-xs font-display transition-all hover:scale-105 bg-purple-500/20 border-purple-400 text-purple-400 hover:bg-purple-500/30"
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
                    </>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
        </div>
      </div>
      {!isEmbed && <BottomNav />}
    </div>
  );
}

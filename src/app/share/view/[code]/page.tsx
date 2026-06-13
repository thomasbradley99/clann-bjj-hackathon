'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { videos } from '@/lib/api-client';
import Link from 'next/link';


interface Drill {
  id: string;
  title: string;
  youtube_url: string;
  youtube_id: string;
  description?: string;
}

interface Perspective {
  quality: 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
  score?: number;
  analysis: string;
  betterMove?: string;
  whyBad?: string;
  consequence?: string;
  drills?: Drill[];
}

interface Event {
  timestamp: number;
  title: string;
  description: string;
  type: string;
  submission: boolean;
  perspectives: {
    [key: string]: Perspective;
  };
  quality?: 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
  fighter?: 'fighter1' | 'fighter2';
  betterMove?: string;
  whyBad?: string;
  consequence?: string;
  drills?: Drill[];
}

interface Video {
  id: string;
  title: string;
  video_url: string;
  status: string;
  ai_analysis: Event[] | { events: Event[]; match_summary?: any };
  created_at: string;
  owner?: {
    name: string;
    gym_name?: string;
  };
}

function getEvents(video: Video | null): Event[] {
  if (!video?.ai_analysis) return [];
  if (typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis)) {
    return (video.ai_analysis as { events: Event[] }).events || [];
  }
  return video.ai_analysis as Event[];
}

export default function SharedVideoPage() {
  const router = useRouter();
  const params = useParams();
  const shareCode = params.code as string;

  const [video, setVideo] = useState<Video | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<number | null>(null);
  const [selectedFighter, setSelectedFighter] = useState<string | null>(null);
  const [expandedDrill, setExpandedDrill] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    loadSharedVideo();
  }, [shareCode]);

  const loadSharedVideo = async () => {
    try {
      const data = await videos.getShared(shareCode);
      setVideo(data.video);
    } catch (err: any) {
      if (err.message?.includes('token') || err.message?.includes('401')) {
        router.push(`/auth/signup?redirect=/share/${shareCode}`);
      } else {
        setError(err.message || 'Failed to load shared video');
      }
    } finally {
      setLoading(false);
    }
  };

  const jumpToTime = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      videoRef.current.play();
    }
  };

  const handlePlayPause = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  const handleRewind = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 5);
    }
  };

  const handleFastForward = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = Math.min(videoRef.current.duration, videoRef.current.currentTime + 10);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isDualPerspective = () => {
    const events = getEvents(video);
    return events[0]?.perspectives !== undefined;
  };

  const getFighterIds = (): [string, string] => {
    const events = getEvents(video);
    if (events.length === 0) return ['', ''];
    
    if (isDualPerspective()) {
      const perspectives = events[0].perspectives || {};
      const ids = Object.keys(perspectives);
      return [ids[0] || '', ids[1] || ''];
    }
    
    return ['fighter1', 'fighter2'];
  };

  const formatFighterLabel = (fighterId: string): string => {
    if (!fighterId) return '';
    return fighterId.split('_').map(word => word.toUpperCase()).join(' ').replace(' GI ', ' GI, ');
  };

  const calculateFighterScore = (events: Event[], fighterId: string): number => {
    const scores: number[] = [];
    
    events.forEach(event => {
      if (isDualPerspective()) {
        const perspective = event.perspectives?.[fighterId];
        if (perspective) {
          if (perspective.score !== undefined) {
            scores.push(perspective.score);
          } else if (perspective.quality) {
            const qualityScores = {
              excellent: 95,
              good: 80,
              inaccuracy: 60,
              mistake: 40,
              blunder: 20
            };
            scores.push(qualityScores[perspective.quality] || 50);
          }
        }
      } else {
        if (event.fighter === fighterId && event.quality) {
          const qualityScores = {
            excellent: 95,
            good: 80,
            inaccuracy: 60,
            mistake: 40,
            blunder: 20
          };
          scores.push(qualityScores[event.quality] || 50);
        }
      }
    });
    
    if (scores.length === 0) return 0;
    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  };

  const calculateScores = (events: Event[]) => {
    const [fighter1Id, fighter2Id] = getFighterIds();
    return {
      fighter1: calculateFighterScore(events, fighter1Id),
      fighter2: calculateFighterScore(events, fighter2Id),
    };
  };

  const getFighterLabels = () => {
    const [fighter1Id, fighter2Id] = getFighterIds();
    return {
      fighter1Label: formatFighterLabel(fighter1Id),
      fighter2Label: formatFighterLabel(fighter2Id),
    };
  };

  const getMistakesForFighter = (fighterId: string) => {
    if (!video?.ai_analysis) return [];
    
    const mistakes: Array<{
      event: Event;
      eventIndex: number;
      quality: string;
      perspective: Perspective;
    }> = [];
    
    getEvents(video).forEach((event, idx) => {
      if (isDualPerspective() && event.perspectives) {
        const perspective = event.perspectives[fighterId];
        if (perspective && ['blunder', 'mistake', 'inaccuracy'].includes(perspective.quality)) {
          mistakes.push({ event, eventIndex: idx, quality: perspective.quality, perspective });
        }
      } else if (event.fighter === fighterId && event.quality && ['blunder', 'mistake', 'inaccuracy'].includes(event.quality)) {
        mistakes.push({ 
          event, 
          eventIndex: idx, 
          quality: event.quality,
          perspective: {
            quality: event.quality,
            analysis: event.description || '',
            betterMove: event.betterMove,
            whyBad: event.whyBad,
            consequence: event.consequence,
            drills: event.drills
          }
        });
      }
    });
    
    mistakes.sort((a, b) => a.event.timestamp - b.event.timestamp);
    return mistakes;
  };

  const getMistakeCounts = (fighterId: string) => {
    const mistakes = getMistakesForFighter(fighterId);
    return {
      blunders: mistakes.filter(m => m.quality === 'blunder').length,
      mistakes: mistakes.filter(m => m.quality === 'mistake').length,
      inaccuracies: mistakes.filter(m => m.quality === 'inaccuracy').length,
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-[#FFD700]">
        <header className="border-b border-[#FFD700]/30">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-4">
            <div className="h-6 w-20 bg-[#FFD700]/20 animate-pulse"></div>
            <div className="h-6 w-48 bg-[#FFD700]/20 animate-pulse"></div>
            <div className="ml-auto h-6 w-24 bg-[#FFD700]/20 animate-pulse"></div>
          </div>
        </header>
        <div className="w-full px-4 sm:px-8 py-4 sm:py-8">
          <div className="border-4 border-[#FFD700] bg-black shadow-[0_0_30px_rgba(255,215,0,0.3)]">
            <div className="flex justify-between items-center px-4 py-2 border-b-2 border-[#FFD700]/30 bg-black">
              <div className="flex items-center gap-4">
                <div className="h-4 w-12 bg-[#FFD700]/20 animate-pulse"></div>
                <div className="h-4 w-24 bg-[#FFD700]/20 animate-pulse"></div>
              </div>
              <div className="h-4 w-20 bg-[#FFD700]/20 animate-pulse"></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-0">
              <div className="lg:col-span-3">
                <div className="border-2 border-[#FFD700]/30 bg-black relative">
                  <div className="aspect-video bg-black/80 flex items-center justify-center">
                    <div className="font-display text-2xl text-[#FFD700]/50 animate-pulse">LOADING VIDEO...</div>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-2">
                <div className="border-2 border-[#FFD700]/30 p-3 bg-black h-full">
                  <div className="h-4 w-32 bg-[#FFD700]/20 mb-3 animate-pulse"></div>
                  <div className="space-y-2">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="h-16 bg-[#FFD700]/10 animate-pulse"></div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !video) {
    return (
      <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
        <div className="text-center">
          <div className="font-display text-2xl mb-4">FAILED TO LOAD VIDEO</div>
          <Link href="/dashboard" className="text-[#FFD700] hover:text-[#FFD700]/80 font-display">
            ← BACK TO DASHBOARD
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-[#FFD700]">
      {/* Header */}
      <header className="border-b border-[#FFD700]/30">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center gap-2 sm:gap-4">
          <Link
            href="/dashboard"
            className="text-[#FFD700]/70 hover:text-[#FFD700] transition-colors font-display text-sm sm:text-base min-h-[44px] flex items-center"
          >
            ← DASHBOARD
          </Link>
          <h1 className="font-display text-lg sm:text-2xl flex-1 min-w-0 truncate">{video.title.toUpperCase()}</h1>
          <div className="px-3 py-1 text-xs font-display border border-[#FFD700]/50 bg-[#FFD700]/10 text-[#FFD700] whitespace-nowrap">
            [SHARED VIDEO]
          </div>
          {video.owner && (
            <div className="hidden sm:block text-xs text-[#FFD700]/50 font-display">
              BY: {video.owner.name}
            </div>
          )}
        </div>
      </header>

      {/* VCR Container */}
      <div className="w-full px-4 sm:px-8 py-4 sm:py-8">
        <div className="border-4 border-[#FFD700] bg-black vcr-inset">
          {/* VCR Status Bar */}
          <div className="flex justify-between items-center px-4 py-2 border-b-2 border-[#FFD700]/30 bg-black">
            <div className="flex items-center gap-4 font-display text-xs text-[#FFD700]">
              <span className="animate-pulse">[REC]</span>
              <span>{formatTime(currentTime)} / {formatTime(duration)}</span>
            </div>
            <div className="text-xs text-[#FFD700]/50 font-display">
              {new Date(video.created_at).toLocaleDateString('en-GB').toUpperCase()}
            </div>
          </div>

          {/* Video + Timeline Row */}
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-0">
            {/* Video Player (3/5 width = 60%) */}
            <div className="lg:col-span-3">
              <div className="border-2 border-[#FFD700]/30 bg-black relative">
                {video.video_url ? (
                  <>
                    <video
                      ref={videoRef}
                      className="w-full cursor-pointer"
                      autoPlay
                      playsInline
                      webkit-playsinline="true"
                      controls={false}
                      preload="metadata"
                      onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                      onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                      onPlay={() => setIsPlaying(true)}
                      onPause={() => setIsPlaying(false)}
                      onClick={handlePlayPause}
                    >
                      <source src={video.video_url} type="video/mp4" />
                      Your browser does not support the video tag.
                    </video>

                    {/* Custom VCR Controls */}
                    <div className="bg-black border-t-2 border-[#FFD700]/30 p-3">
                      {/* Progress Bar */}
                      <div className="mb-3">
                        <div
                          className="py-2 cursor-pointer"
                          onClick={(e) => {
                            if (!videoRef.current) return;
                            const barElement = e.currentTarget.querySelector('.progress-bar');
                            if (!barElement) return;
                            const rect = barElement.getBoundingClientRect();
                            const percent = (e.clientX - rect.left) / rect.width;
                            videoRef.current.currentTime = percent * videoRef.current.duration;
                          }}
                        >
                          <div className="progress-bar h-2 bg-[#FFD700]/20 relative">
                          <div
                            className="h-full bg-[#FFD700] transition-all"
                            style={{ width: `${(currentTime / (duration || 1)) * 100}%` }}
                          />
                          </div>
                        </div>
                      </div>

                      {/* Control Buttons */}
                      <div className="flex items-center justify-center gap-2 sm:gap-4">
                        <button
                          onClick={handleRewind}
                          className="px-3 sm:px-4 py-3 min-h-[44px] bg-black border-2 border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] font-display text-xs sm:text-sm transition-all"
                        >
                          <span className="hidden sm:inline">«« </span>-5<span className="hidden sm:inline">S</span>
                        </button>
                        <button
                          onClick={handlePlayPause}
                          className="px-4 sm:px-6 py-3 min-h-[44px] bg-[#FFD700] hover:bg-[#FFD700]/90 text-black font-display text-base sm:text-lg transition-all btn-bevel"
                        >
                          {isPlaying ? (<><span className="hidden sm:inline">|| </span>PAUSE</>) : (<><span className="hidden sm:inline">&gt; </span>PLAY</>)}
                        </button>
                        <button
                          onClick={handleFastForward}
                          className="px-3 sm:px-4 py-3 min-h-[44px] bg-black border-2 border-[#FFD700]/50 hover:border-[#FFD700] text-[#FFD700] font-display text-xs sm:text-sm transition-all"
                        >
                          +10<span className="hidden sm:inline">S »»</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="aspect-video flex items-center justify-center text-[#FFD700]/50 font-display">
                    NO VIDEO AVAILABLE
                  </div>
                )}
              </div>
            </div>

            {/* Timeline Sidebar (2/5 width = 40%) */}
            <div className="lg:col-span-2">
            <div className="border-2 border-[#FFD700]/30 p-3 bg-black h-full">
              <h2 className="font-display text-sm mb-3 border-b border-[#FFD700]/30 pb-2 text-[#FFD700]">MATCH TIMELINE</h2>

              {video.status === 'completed' && getEvents(video).length > 0 && (
                <>
                  {/* Head-to-Head Scores */}
                  {(() => {
                    const [fighter1Id, fighter2Id] = getFighterIds();
                    const { fighter1Label, fighter2Label } = getFighterLabels();
                    const scores = calculateScores(getEvents(video));
                    const fighter1Counts = getMistakeCounts(fighter1Id);
                    const fighter2Counts = getMistakeCounts(fighter2Id);
                    
                    return (
                      <div className="mb-4 p-3 border border-[#FFD700]/50 bg-black">
                        <div className="grid grid-cols-2 gap-2">
                          {/* Fighter 1 */}
                          <div className="border-l-4 border-blue-500 pl-3 py-2">
                            <div className="text-blue-400 font-display text-xs mb-1">
                              {fighter1Label}
                            </div>
                            <div className="text-2xl font-display text-[#FFD700] mb-1">
                              {scores.fighter1}/100
                            </div>
                            <div className="text-xs text-[#FFD700]/70 font-display">
                              {fighter1Counts.blunders > 0 && `🔴 ${fighter1Counts.blunders} `}
                              {fighter1Counts.mistakes > 0 && `🟠 ${fighter1Counts.mistakes} `}
                              {fighter1Counts.inaccuracies > 0 && `🟡 ${fighter1Counts.inaccuracies}`}
                              {fighter1Counts.blunders === 0 && fighter1Counts.mistakes === 0 && fighter1Counts.inaccuracies === 0 && '✅ No mistakes'}
                        </div>
                      </div>

                          {/* Fighter 2 */}
                          <div className="border-l-4 border-orange-500 pl-3 py-2">
                            <div className="text-orange-400 font-display text-xs mb-1">
                              {fighter2Label}
                        </div>
                            <div className="text-2xl font-display text-[#FFD700] mb-1">
                              {scores.fighter2}/100
                        </div>
                            <div className="text-xs text-[#FFD700]/70 font-display">
                              {fighter2Counts.blunders > 0 && `🔴 ${fighter2Counts.blunders} `}
                              {fighter2Counts.mistakes > 0 && `🟠 ${fighter2Counts.mistakes} `}
                              {fighter2Counts.inaccuracies > 0 && `🟡 ${fighter2Counts.inaccuracies}`}
                              {fighter2Counts.blunders === 0 && fighter2Counts.mistakes === 0 && fighter2Counts.inaccuracies === 0 && '✅ No mistakes'}
                        </div>
                        </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Timeline Events */}
                  <div className="space-y-1 max-h-[50vh] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-[#FFD700]/50 scrollbar-track-black">
                    {getEvents(video).map((event, idx) => {
                      const events = getEvents(video);
                      const isActive = currentTime >= event.timestamp && 
                        (idx === events.length - 1 || currentTime < events[idx + 1].timestamp);
                      const [fighter1Id, fighter2Id] = getFighterIds();
                      
                      const getQualityEmoji = (quality: string, isSubmission: boolean) => {
                        if (isSubmission) {
                          if (quality === 'blunder') return '💀';
                          if (quality === 'excellent') return '⚔️';
                        }
                        if (quality === 'excellent' || quality === 'good') return '🟢';
                        if (quality === 'inaccuracy') return '🟡';
                        if (quality === 'mistake') return '🟠';
                        if (quality === 'blunder') return '🔴';
                        return '⚪';
                      };
                      
                      const fighter1Quality = event.perspectives?.[fighter1Id]?.quality || '';
                      const fighter2Quality = event.perspectives?.[fighter2Id]?.quality || '';
                      const isSubmission = event.submission === true;
                      
                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            jumpToTime(event.timestamp);
                            setSelectedEvent(idx);
                          }}
                          className={`w-full text-left transition-all border-l-2 ${
                            isActive
                              ? 'bg-green-900/20 border-l-green-500'
                              : 'border-l-[#FFD700]/20 bg-black hover:bg-[#FFD700]/5'
                          }`}
                        >
                          <div className="flex items-center gap-2 py-2 px-2">
                            <span className="text-base min-w-[24px] text-center">
                              {fighter1Quality && getQualityEmoji(fighter1Quality, isSubmission)}
                            </span>
                            
                            <div className="flex-1 text-center">
                              <div className="font-display text-[10px] text-[#FFD700]/70">
                                {formatTime(event.timestamp)}
                              </div>
                              <div className="font-display text-xs text-[#FFD700] mt-0.5">
                                {(event.title || 'EVENT').toUpperCase()}
                              </div>
                            </div>
                            
                            <span className="text-base min-w-[24px] text-center">
                              {fighter2Quality && getQualityEmoji(fighter2Quality, isSubmission)}
                            </span>
                          </div>
                          
                          {selectedEvent === idx && isDualPerspective() && event.perspectives && 
                           event.perspectives[fighter1Id] && event.perspectives[fighter2Id] && (
                            <div className="px-2 pb-2 text-[10px] bg-[#FFD700]/5 border-t border-[#FFD700]/20">
                              <div className="grid grid-cols-2 gap-1 mt-2">
                                <div className="border-l-2 border-blue-500 pl-2 py-1.5 bg-blue-900/10">
                                  <div className="text-blue-400 font-display text-[9px] mb-1">
                                    {formatFighterLabel(fighter1Id)}
                                  </div>
                                  <div className="text-[#FFD700]/90 leading-tight">
                                    {event.perspectives[fighter1Id].analysis}
                                  </div>
                                </div>
                                
                                <div className="border-l-2 border-orange-500 pl-2 py-1.5 bg-orange-900/10">
                                  <div className="text-orange-400 font-display text-[9px] mb-1">
                                    {formatFighterLabel(fighter2Id)}
                                  </div>
                                  <div className="text-[#FFD700]/90 leading-tight">
                                    {event.perspectives[fighter2Id].analysis}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
            </div>
          </div>

          {/* Fighter Selection & Analysis Section */}
          {video.status === 'completed' && getEvents(video).length > 0 && (
            <div className="border-t-2 border-[#FFD700]/30 bg-black p-6">
              {/* Fighter Selection Toggle */}
              <div className="mb-8">
                <h2 className="font-display text-sm mb-4 text-[#FFD700]">SELECT YOUR FIGHTER:</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(() => {
                    const [fighter1Id, fighter2Id] = getFighterIds();
                    const scores = calculateScores(getEvents(video));
                    const fighter1Counts = getMistakeCounts(fighter1Id);
                    const fighter2Counts = getMistakeCounts(fighter2Id);
                    
                    return (
                      <>
                        <button
                          onClick={() => setSelectedFighter(fighter1Id)}
                          className={`p-4 border-2 transition-all font-display text-left ${
                            selectedFighter === fighter1Id
                              ? 'border-blue-500 bg-blue-900/20'
                              : 'border-[#FFD700]/30 hover:border-blue-500/50'
                          }`}
                        >
                          <div className="text-lg text-blue-400 mb-2">
                            {formatFighterLabel(fighter1Id)}
                          </div>
                          <div className="text-2xl text-[#FFD700] mb-2">
                            {scores.fighter1}/100
                          </div>
                          <div className="text-xs text-[#FFD700]/70 font-display">
                            {fighter1Counts.blunders > 0 && `🔴 ${fighter1Counts.blunders} `}
                            {fighter1Counts.mistakes > 0 && `🟠 ${fighter1Counts.mistakes} `}
                            {fighter1Counts.inaccuracies > 0 && `🟡 ${fighter1Counts.inaccuracies}`}
                            {fighter1Counts.blunders === 0 && fighter1Counts.mistakes === 0 && fighter1Counts.inaccuracies === 0 && '✅ No mistakes'}
                          </div>
                        </button>
                        
                        <button
                          onClick={() => setSelectedFighter(fighter2Id)}
                          className={`p-4 border-2 transition-all font-display text-left ${
                            selectedFighter === fighter2Id
                              ? 'border-orange-500 bg-orange-900/20'
                              : 'border-[#FFD700]/30 hover:border-orange-500/50'
                          }`}
                        >
                          <div className="text-lg text-orange-400 mb-2">
                            {formatFighterLabel(fighter2Id)}
                          </div>
                          <div className="text-2xl text-[#FFD700] mb-2">
                            {scores.fighter2}/100
                          </div>
                          <div className="text-xs text-[#FFD700]/70 font-display">
                            {fighter2Counts.blunders > 0 && `🔴 ${fighter2Counts.blunders} `}
                            {fighter2Counts.mistakes > 0 && `🟠 ${fighter2Counts.mistakes} `}
                            {fighter2Counts.inaccuracies > 0 && `🟡 ${fighter2Counts.inaccuracies}`}
                            {fighter2Counts.blunders === 0 && fighter2Counts.mistakes === 0 && fighter2Counts.inaccuracies === 0 && '✅ No mistakes'}
                          </div>
                        </button>
                      </>
                    );
                  })()}
                </div>
              </div>
              
              {/* Analysis Section */}
              {selectedFighter ? (
                <div>
                  <h2 className="font-display text-lg mb-6 text-[#FFD700]">
                    FIGHTER ANALYSIS - {formatFighterLabel(selectedFighter)}
                  </h2>
                  
                  {(() => {
                    const mistakes = getMistakesForFighter(selectedFighter);
                    
                    if (mistakes.length === 0) {
                      return (
                        <div className="text-center py-12 border border-[#FFD700]/30 bg-black">
                          <div className="text-2xl mb-4">✅</div>
                          <div className="font-display text-sm text-[#FFD700]">
                            NO MAJOR MISTAKES DETECTED
                          </div>
                          <div className="text-xs text-[#FFD700]/50 mt-2">
                            Great performance!
                          </div>
                        </div>
                      );
                    }
                    
                    return (
                      <div className="space-y-6">
                        {mistakes.map(({ event, eventIndex, quality, perspective }) => (
                          <button
                            key={eventIndex}
                            onClick={() => {
                              jumpToTime(event.timestamp);
                              setSelectedEvent(eventIndex);
                            }}
                            className={`w-full text-left border-2 p-6 transition-all cursor-pointer ${
                              quality === 'blunder' ? 'border-red-500/50 bg-red-900/10 hover:border-red-500 hover:bg-red-900/20' :
                              quality === 'mistake' ? 'border-orange-500/50 bg-orange-900/10 hover:border-orange-500 hover:bg-orange-900/20' :
                              'border-yellow-500/50 bg-yellow-900/10 hover:border-yellow-500 hover:bg-yellow-900/20'
                            } hover:scale-[1.01]`}
                          >
                            <div className="flex items-start justify-between mb-4">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-2xl">
                                    {quality === 'blunder' && '🔴'}
                                    {quality === 'mistake' && '🟠'}
                                    {quality === 'inaccuracy' && '🟡'}
                                  </span>
                                  <span className="font-display text-lg text-[#FFD700]">
                                    {quality.toUpperCase()} @ {formatTime(event.timestamp)}
                                </span>
                                </div>
                                <div className="font-display text-sm text-[#FFD700]/70">
                                  {event.title}
                                </div>
                              </div>
                            </div>
                            
                            <div className="mb-4">
                              <p className="text-sm text-[#FFD700]/90 leading-relaxed">
                                {perspective.analysis}
                              </p>
                            </div>
                            
                            {perspective.whyBad && (
                              <div className="mb-4 p-3 border border-red-500/30 bg-red-900/20">
                                <p className="font-display text-red-400 text-xs mb-2">❌ WHY THIS WAS BAD:</p>
                                <p className="text-sm text-[#FFD700]/90 leading-relaxed">
                                  {perspective.whyBad}
                                </p>
                              </div>
                            )}
                            
                            {perspective.betterMove && (
                              <div className="mb-4 p-3 border border-green-500/30 bg-green-900/20">
                                <p className="font-display text-green-400 text-xs mb-2">✅ BETTER MOVE:</p>
                                <p className="text-sm text-[#FFD700]/90 leading-relaxed">
                                  {perspective.betterMove}
                                </p>
                                </div>
                              )}
                            
                            {perspective.consequence && (
                              <div className="mb-4 p-3 border border-orange-500/30 bg-orange-900/20">
                                <p className="font-display text-orange-400 text-xs mb-2">⚠️ CONSEQUENCE:</p>
                                <p className="text-sm text-[#FFD700]/90 leading-relaxed">
                                  {perspective.consequence}
                                </p>
                                </div>
                              )}

                            {perspective.drills && perspective.drills.length > 0 && (
                              <div>
                                <p className="font-display text-xs text-[#FFD700] mb-3">📚 TRAINING DRILL TO FIX THIS:</p>
                                {perspective.drills.slice(0, 1).map(drill => (
                                  <div key={drill.id} className="border border-[#FFD700]/30 bg-black p-3">
                                    <div className="flex flex-col md:flex-row gap-3">
                                      <div className="md:w-64 flex-shrink-0">
                                        {expandedDrill === drill.id ? (
                                          <div className="aspect-video relative bg-black border border-[#FFD700]/30">
                                          <iframe
                                              src={`https://www.youtube.com/embed/${drill.youtube_id}?autoplay=1`}
                                            title={drill.title}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                            className="w-full h-full"
                                          />
                                            <button
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setExpandedDrill(null);
                                              }}
                                              className="absolute -top-2 -right-2 w-6 h-6 bg-[#FFD700] hover:bg-[#FFD700]/80 text-black rounded-full flex items-center justify-center text-sm font-bold z-10"
                                            >
                                              ×
                                            </button>
                                          </div>
                                        ) : (
                                          <div
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setExpandedDrill(drill.id);
                                            }}
                                            className="aspect-video relative bg-black border border-[#FFD700]/30 flex items-center justify-center group hover:border-[#FFD700] transition-colors cursor-pointer"
                                          >
                                            <img
                                              src={`https://img.youtube.com/vi/${drill.youtube_id}/mqdefault.jpg`}
                                              alt={drill.title}
                                              className="w-full h-full object-cover"
                                            />
                                            <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover:bg-black/20 transition-all">
                                              <div className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center">
                                                <div className="w-0 h-0 border-t-6 border-t-transparent border-l-8 border-l-white border-b-6 border-b-transparent ml-0.5"></div>
                                              </div>
                                            </div>
                                        </div>
                                        )}
                                        </div>

                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm font-display text-[#FFD700] mb-2 leading-relaxed">
                                          {drill.title}
                                        </p>
                                        {drill.description && (
                                          <p className="text-xs text-[#FFD700]/70 leading-relaxed">
                                            {drill.description}
                                          </p>
                                        )}
                                        {!expandedDrill && (
                                          <p className="text-xs text-[#FFD700]/50 mt-2 font-display">
                                            [CLICK TO WATCH →]
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                                </div>
                              )}
                          </button>
                        ))}
                        </div>
                      );
                  })()}
                  
                  {/* CTA */}
                  <div className="mt-8 border-4 border-green-500 bg-green-900/20 p-6 text-center">
                    <p className="font-display text-lg text-green-400 mb-4">
                      WANT YOUR OWN AI ANALYSIS?
                    </p>
                    <Link
                      href="/dashboard"
                      className="inline-block w-full py-3 bg-green-500 hover:bg-green-400 text-black font-display text-lg transition-colors"
                    >
                      UPLOAD YOUR ROLL →
                    </Link>
                    <p className="text-xs text-green-400/70 mt-3 font-display">
                      ✓ 2 FREE VIDEO ANALYSES
                    </p>
                  </div>
                  </div>
              ) : (
                <div className="text-center py-16 border-2 border-[#FFD700]/50 bg-black">
                  <div className="text-4xl mb-4">👆</div>
                  <div className="font-display text-xl text-[#FFD700] mb-2">
                    SELECT A FIGHTER ABOVE
                  </div>
                  <div className="font-display text-sm text-[#FFD700]/70">
                    Click on a fighter to view their detailed analysis
                  </div>
                </div>
              )}
            </div>
          )}
      </div>
      </div>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { videos, auth, getToken } from '@/lib/api-client';
import VideoPlayer from '../components/VideoPlayer';
import FighterSelection from '../components/FighterSelection';
import KeyMomentsCarousel from '../components/KeyMomentsCarousel';
import SubmissionsList from '../components/SubmissionsList';
import PositionTimeline from '@/components/PositionTimeline';
import BottomNav from '@/components/BottomNav';
import dynamic from 'next/dynamic';

const RoganAICoach = dynamic(() => import('@/components/RoganAICoach'), {
  ssr: false,
  loading: () => null
});


export default function VideoPage() {
  const params = useParams();
  const router = useRouter();
  const videoId = params.id as string;
  
  const [video, setVideo] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedFighterId, setSelectedFighterId] = useState<string | null>(null);
  const [currentMomentIndex, setCurrentMomentIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isShared, setIsShared] = useState(false);
  const [shareCode, setShareCode] = useState<string | null>(null);
  const [urlParamsReady, setUrlParamsReady] = useState(false);
  const [isEmbed, setIsEmbed] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const isCompactEmbed = isEmbed && !isDemoMode;
  const showBottomNav = !isEmbed && !isDemoMode;

  // First: Extract URL params
  useEffect(() => {
    const url = new URL(window.location.href);
    const embedParam = url.searchParams.get('embed');
    const demoParam = url.searchParams.get('demo');
    const isInIframe = window.self !== window.top;
    
    // Only consider it embedded if BOTH: URL has embed=true AND it's actually in an iframe
    // If URL has embed=true but NOT in iframe, remove the param (it was incorrectly set)
    if (embedParam === 'true' && !isInIframe) {
      // Remove embed param if it exists but we're not actually embedded
      url.searchParams.delete('embed');
      window.history.replaceState({}, '', url.toString());
      setIsEmbed(false);
    } else if (isInIframe) {
      // Actually in an iframe - set embed param if not already set
      if (!embedParam) {
        url.searchParams.set('embed', 'true');
        window.history.replaceState({}, '', url.toString());
      }
      setIsEmbed(true);
    } else {
      // Not in iframe and no embed param - normal viewing
      setIsEmbed(false);
    }
    
    const isSharedVideo = url.searchParams.get('shared') === 'true';
    const code = url.searchParams.get('code');
    setIsDemoMode(demoParam === 'true');
    setIsShared(isSharedVideo);
    setShareCode(code);
    setUrlParamsReady(true); // Signal that URL params are ready
  }, []);

  // Send height to parent iframe when embedded
  useEffect(() => {
    if (isEmbed && typeof window !== 'undefined' && window.parent !== window) {
      const sendHeight = () => {
        const extraPadding = isDemoMode ? 16 : 100;
        // Get the actual content height with extra padding to prevent scrollbars
        const height = Math.max(
          document.body.scrollHeight,
          document.body.offsetHeight,
          document.documentElement.clientHeight,
          document.documentElement.scrollHeight,
          document.documentElement.offsetHeight
        ) + extraPadding;
        window.parent.postMessage({ type: 'resize', source: 'video', height }, '*');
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
  }, [isEmbed, video, isDemoMode]);

  // Then: Load video ONLY after URL params are extracted
  useEffect(() => {
    if (!urlParamsReady) return; // Wait for URL params to be ready
    
    const loadVideo = async () => {
      try {
        let response;
        
        // If this is a shared video with a share code, use the public endpoint
        if (isShared && shareCode) {
          response = await videos.getShared(shareCode);
        } else {
          // Otherwise use the authenticated endpoint
          response = await videos.get(videoId);
        }
        
        // Backend returns { video: videoData }, so extract the video object
        const data = response.video || response;
        
        setVideo(data);
        setLoading(false);
      } catch (error) {
        console.error('Failed to load video:', error);
        setLoading(false);
      }
    };
    
    loadVideo();
  }, [urlParamsReady, isShared, shareCode, videoId]);

  // Auto-refresh if video is uploaded or processing but not analyzed yet
  useEffect(() => {
    if (video && (video.status === 'uploaded' || video.status === 'processing') && !video.ai_analysis) {
      const pollInterval = setInterval(async () => {
        // Re-fetch the video to check status
        try {
          const response = isShared && shareCode 
            ? await videos.getShared(shareCode)
            : await videos.get(videoId);
          const data = response.video || response;
          setVideo(data);
        } catch (error) {
          console.error('Polling error:', error);
        }
      }, 10000); // Check every 10 seconds
      return () => clearInterval(pollInterval);
    }
  }, [video, isShared, shareCode, videoId]);

  // Fetch user data to check if admin (for Rogan AI coach feature)
  useEffect(() => {
    // Skip if shared/embedded video OR if no token exists
    if (isShared || isEmbed || !getToken()) {
      return;
    }
    
    const fetchUser = async () => {
      try {
        const userData = await auth.me();
        setUser(userData.user);
      } catch (error) {
        // User not logged in or token expired
        // Silently fail - this is expected for unauthenticated users
        // Clear invalid token if it exists
        if (getToken()) {
          localStorage.removeItem('token');
        }
      }
    };
    
    fetchUser();
  }, [isShared, isEmbed]);

  const jumpToTime = (time: number) => {
    setCurrentTime(time);
  };

  if (loading) {
    return <div className="p-8 text-white">Loading...</div>;
  }

  if (!video || (video.status !== 'completed' && video.status !== 'uploaded' && video.status !== 'processing')) {
    return <div className="p-8 text-white">Video not available</div>;
  }

  const analysis = typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) 
    ? video.ai_analysis 
    : null;

  // If video is processing, show video player with processing banner
  if (video.status === 'processing') {
    return (
      <div className={`${isCompactEmbed ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen'} bg-black text-white relative`}>
        {/* Shared Video Banner */}
        {isShared && (
          <div className="bg-[#FFD700] text-black text-center py-2 px-4">
            <div className="font-display text-sm font-bold">
              🔗 VIEWING SHARED ROLL
          </div>
              </div>
        )}

        {/* Processing Banner */}
        <div className="bg-[#FFD700] text-black text-center py-2 px-4">
          <div className="font-display text-sm font-bold flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            ANALYZING YOUR ROLL... (2-5 minutes)
                </div>
              </div>


        {/* Video Player */}
        <div className="max-w-6xl mx-auto px-4 py-6">
          <VideoPlayer
            videoUrl={video.video_url || ''}
                  currentTime={currentTime}
            onTimeUpdate={setCurrentTime}
                  onSeek={jumpToTime}
                />
            </div>

        {/* Processing Message */}
        <div className="max-w-6xl mx-auto px-4 py-8">
                          <div className="text-center">
            <div className="bg-[#FFD700]/10 border border-[#FFD700]/30 rounded-lg p-6 max-w-md mx-auto">
              <div className="text-[#FFD700] font-display text-lg mb-2">
                🔄 AI Analysis in Progress
                            </div>
              <div className="text-white/70 text-sm mb-4">
                Key moments, submissions, and position timeline will appear here when analysis completes.
                            </div>
              <div className="text-[#FFD700]/70 text-xs">
                You can watch your roll while we analyze it!
                        </div>
                        </div>
                        </div>
                        </div>
        {showBottomNav && <BottomNav />}
      </div>
    );
  }


  // If video is uploaded but no analysis yet, show video player with loading state
  if (!analysis) {
    return (
      <div className={`${isCompactEmbed ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen'} bg-black text-white relative`}>
        {/* Shared Video Banner */}
        {isShared && (
          <div className="bg-[#FFD700] text-black text-center py-2 px-4">
            <div className="font-display text-sm font-bold">
              🔗 VIEWING SHARED ROLL
                              </div>
                                </div>
                              )}

        {/* Processing Banner */}
        <div className="bg-[#FFD700] text-black text-center py-2 px-4">
          <div className="font-display text-sm font-bold flex items-center justify-center gap-2">
            <div className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin"></div>
            ANALYZING YOUR ROLL... (2-5 minutes)
                                  </div>
                                </div>
                                
              
        {/* Video Player */}
        <div className="max-w-6xl mx-auto px-4 py-6">
          <VideoPlayer
            videoUrl={video.video_url || ''}
                  currentTime={currentTime}
            onTimeUpdate={setCurrentTime}
                  onSeek={jumpToTime}
                />
            </div>

        {/* Processing Message */}
        <div className="max-w-6xl mx-auto px-4 py-8">
          <div className="text-center">
            <div className="bg-[#FFD700]/10 border border-[#FFD700]/30 rounded-lg p-6 max-w-md mx-auto">
              <div className="text-[#FFD700] font-display text-lg mb-2">
                🔄 AI Analysis in Progress
                            </div>
              <div className="text-white/70 text-sm mb-4">
                Key moments, submissions, and position timeline will appear here when analysis completes.
                            </div>
              <div className="text-[#FFD700]/70 text-xs">
                You can watch your roll while we analyze it!
                          </div>
                          </div>
                            </div>
                    </div>
        {showBottomNav && <BottomNav />}
      </div>
    );
  }

  // Extract fighters
  const fighters = Object.entries(analysis.fighter_stats || {}).map(([id, stats]: [string, any]) => ({
    id,
    name: id.replace(/_/g, ' ').toUpperCase(),
    points: stats.total_points || 0,
    submissions: stats.submissions || 0,
    blunders: stats.blunders || 0,
    takedowns: stats.takedowns || 0,
  }));

  // Auto-select first fighter if none selected
  if (!selectedFighterId && fighters.length > 0) {
    setSelectedFighterId(fighters[0].id);
  }

  // Get selected fighter's data
  const selectedFighter = fighters.find(f => f.id === selectedFighterId);
  const rawMoments = selectedFighterId 
    ? (analysis.key_moments || [])
        .filter((m: any) => {
          // Show moments where this fighter has coaching advice (mistakes/blunders)
          const perspective = m.perspectives?.[selectedFighterId];
          return perspective && perspective.whyBad && perspective.betterMove;
        })
        .slice(0, 4)
        .map((m: any) => ({
          timestamp: m.timestamp,
          title: m.title,
          what_you_did: m.perspectives[selectedFighterId].whyBad,
          what_to_do_instead: m.perspectives[selectedFighterId].betterMove,
        }))
    : [];

  // Ensure consistent length - pad with placeholder moments if needed
  const selectedMoments = [...rawMoments];
  while (selectedMoments.length < 4) {
    selectedMoments.push({
      timestamp: 0,
      title: 'No more moments',
      what_you_did: 'This fighter has no additional key moments to review.',
      what_to_do_instead: 'Focus on the moments above and keep training!',
    });
  }

  // Get submissions for selected fighter
  const events = analysis.events || [];
  const submissions = selectedFighterId
    ? events
        .filter((e: any) => e.submission && e.perspectives?.[selectedFighterId])
        .map((e: any) => ({
          timestamp: e.timestamp,
          type: e.title,
          completed: true,
        }))
    : [];

  const handleNextMoment = () => {
    setCurrentMomentIndex((prev) => (prev + 1) % selectedMoments.length);
  };

  const handlePrevMoment = () => {
    setCurrentMomentIndex((prev) => (prev - 1 + selectedMoments.length) % selectedMoments.length);
  };
                  
  return (
    <div className={`${isCompactEmbed ? 'h-screen flex flex-col overflow-hidden' : 'min-h-screen'} bg-black text-white relative`}>
      {/* Shared Video Banner - Hidden when embedded */}
      {isShared && !isEmbed && (
        <>
          <div className="bg-[#FFD700] text-black text-center py-2 px-4">
            <div className="font-display text-sm font-bold">
              🔗 VIEWING SHARED ROLL
            </div>
          </div>
          
          {/* Sign up prompt for unauthenticated users */}
          {!getToken() && shareCode && (
            <div className="bg-[#FFD700]/20 border border-[#FFD700]/50 mx-4 mt-4 p-4 rounded-lg">
              <div className="text-center space-y-3">
                <p className="text-white font-display text-sm">
                  Sign in to create an account and this roll will be added to your account
                </p>
                <button
                  onClick={() => {
                    const redirectPath = `/videos/${videoId}?shared=true&code=${shareCode}`;
                    router.push(`/auth/login?shareCode=${shareCode}&redirect=${encodeURIComponent(redirectPath)}`);
                  }}
                  className="bg-[#FFD700] text-black px-6 py-2 rounded font-display font-bold hover:bg-[#FFD700]/90 transition-all"
                >
                  Sign In / Sign Up
                </button>
              </div>
            </div>
          )}
        </>
      )}

                        
      <div className={`max-w-6xl mx-auto ${isCompactEmbed ? 'flex-1 flex flex-col min-h-0 h-full' : ''} ${!isShared && !isCompactEmbed ? 'pb-16 lg:pb-0' : ''}`}>
        <div className={`grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8 ${isCompactEmbed ? 'flex-1 min-h-0' : ''}`}>
          {/* Video Player - Show on all devices */}
          <div className={`lg:col-span-2 ${isCompactEmbed ? 'flex flex-col min-h-0' : ''}`}>
            <div className={`px-4 lg:px-0 ${isCompactEmbed ? 'flex-1 flex flex-col min-h-0' : ''}`}>
              <VideoPlayer
                videoUrl={video.video_url || ''}
                currentTime={currentTime}
                onTimeUpdate={setCurrentTime}
                onSeek={jumpToTime}
              />
            </div>
          </div>

          {/* Right: Analysis - Clean Sidebar */}
          <div className={`lg:col-span-1 space-y-4 lg:space-y-6 px-4 lg:px-0 pt-4 lg:pt-0 ${isCompactEmbed ? 'flex flex-col min-h-0 overflow-y-auto' : ''}`}>
            <FighterSelection
              fighters={fighters}
              selectedFighterId={selectedFighterId}
              onSelect={setSelectedFighterId}
            />

            {selectedFighter && selectedMoments.length > 0 && (
              <KeyMomentsCarousel
                moments={selectedMoments}
                currentIndex={currentMomentIndex}
                onNext={handleNextMoment}
                onPrev={handlePrevMoment}
                onMomentClick={jumpToTime}
                shareCode={video.share_code}
              />
            )}
          </div>
        </div>

        {/* Keep embed mode compact for iframe demo: no long timeline/submissions below */}
        {!isCompactEmbed && (
          <div className="space-y-4 lg:space-y-6 px-4 lg:px-0 mt-4 lg:mt-8">
            {selectedFighter && analysis.position_timeline && (
              <PositionTimeline
                data={analysis.position_timeline}
                currentTime={currentTime}
                onSeek={jumpToTime}
                selectedFighterId={selectedFighterId || undefined}
                events={analysis.events || []}
              />
            )}
            
            {selectedFighter && submissions.length > 0 && (
              <SubmissionsList
                submissions={submissions}
                onSubmissionClick={jumpToTime}
              />
            )}
          </div>
        )}
      </div>

      {/* Rogan AI Coach - Admin Only */}
      {user?.is_admin && analysis && (
        <RoganAICoach
          video={video}
          analysis={analysis}
        />
      )}
      
      {/* Bottom Navigation - Mobile only, hide only on embedded videos */}
      {showBottomNav && <BottomNav />}
    </div>
  );
}


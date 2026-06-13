'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { videos, auth, removeToken, uploadToS3, gamification, getToken } from '@/lib/api-client';
import { useUpload } from '@/contexts/UploadContext';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';

interface Video {
  id: string;
  title: string;
  status: string;
  created_at: string;
  duration?: number;
  ai_analysis?: any;
  user_fighter_id?: string;
  user_id?: string;
  user_name?: string;
  user_email?: string;
  thumbnail_url?: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  belt_rank?: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
  is_admin?: boolean;
}

interface Athlete {
  id: number;
  description: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { startUpload, uploads } = useUpload();
  const [user, setUser] = useState<User | null>(null);
  const [videoList, setVideoList] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [identifyingAthletes, setIdentifyingAthletes] = useState(false);
  const [athleteSelection, setAthleteSelection] = useState<{
    videoId: string;
    athletes: Athlete[];
  } | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [openMenuVideoId, setOpenMenuVideoId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [processedVideoIds, setProcessedVideoIds] = useState<Set<string>>(new Set());

  // Detect mobile device
  useEffect(() => {
    const checkMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
    setIsMobile(checkMobile);
  }, []);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setOpenMenuVideoId(null);
    if (openMenuVideoId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [openMenuVideoId]);

  useEffect(() => {
    loadData();
  }, []);

  // Auto-refresh if any videos are processing or uploaded (waiting for analysis)
  useEffect(() => {
    const hasProcessing = videoList.some(v => v.status === 'processing' || v.status === 'pending' || v.status === 'uploaded');
    if (hasProcessing) {
      const pollInterval = setInterval(async () => {
        await loadData();
      }, 5000); // Refresh every 5 seconds
      return () => clearInterval(pollInterval);
    }
  }, [videoList]);

  // Check for newly completed videos and award processing XP
  useEffect(() => {
    // Don't run if user not loaded or not authenticated
    if (!user || !getToken()) return;
    
    const checkCompletedVideos = async () => {
      for (const video of videoList) {
        // Skip if already processed
        if (processedVideoIds.has(video.id)) continue;
        
        // Only process videos that belong to the current user (not admin-viewed videos)
        if (video.user_id && video.user_id !== user.id) continue;
        
        // If video is completed, has fighter selected, and has analysis, award XP
        if (
          video.status === 'completed' &&
          video.user_fighter_id &&
          video.ai_analysis
        ) {
          try {
            await gamification.updateProcessing(video.id);
            setProcessedVideoIds(prev => new Set(prev).add(video.id));
          } catch (error: any) {
            // Only log if it's not an expected error (auth, already processed, etc.)
            const errorMessage = error?.message || String(error);
            if (!errorMessage.includes('fighter not selected') && 
                !errorMessage.includes('already awarded') &&
                !errorMessage.includes('not completed') &&
                !errorMessage.includes('Video not found') &&
                !errorMessage.includes('Access token required') &&
                !errorMessage.includes('access token') &&
                !errorMessage.includes('Unauthorized')) {
              console.error('⚠️ Failed to award processing XP:', errorMessage);
            }
            // Still mark as processed to avoid retrying
            setProcessedVideoIds(prev => new Set(prev).add(video.id));
          }
        }
      }
    };
    
    checkCompletedVideos();
  }, [videoList, processedVideoIds, user]);

  // Warn user if they try to leave during upload
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (uploads.some(u => u.state === 'uploading')) {
        e.preventDefault();
        e.returnValue = 'Video upload in progress. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [uploads]);

  const loadData = async () => {
    try {
      const userData = await auth.me();
      setUser(userData.user);

      // If user is admin, fetch all videos. Otherwise fetch only their videos.
      const videosData = userData.user.is_admin
        ? await videos.listAll()
        : await videos.list();

      setVideoList(videosData.videos);

    } catch (error) {
      console.error('Failed to load data:', error);
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };


  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('📁 handleFileUpload triggered');
    const files = e.target.files;
    if (!files || files.length === 0) {
      console.log('⚠️ No files selected');
      return;
    }

    // Convert FileList to array
    const fileArray = Array.from(files);
    console.log('📂 Files to upload:', fileArray.map(f => f.name));

    // Start the upload using global context, refresh list when upload completes
    await startUpload(fileArray, () => loadData());

    // Reset file input
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;

    // Convert FileList to array and filter for videos only
    const fileArray = Array.from(files).filter(file => file.type.startsWith('video/'));
    
    if (fileArray.length === 0) {
      alert('Please drop video files only.');
      return;
    }

    // Start the upload using global context
    await startUpload(fileArray, () => loadData());
  };

  const handleAthleteSelect = async (athleteDescription: string) => {
    if (!athleteSelection) return;

    try {
      // Trigger full analysis with athlete focus
      await videos.process(athleteSelection.videoId, athleteDescription);
      
      // Close modal
      setAthleteSelection(null);
      
      // Refresh video list
      await loadData();
      
      alert('Analysis started! You\'ll receive an email when complete.');
    } catch (error: any) {
      alert(`Failed to start analysis: ${error.message}`);
    }
  };

  // Extract fighter IDs from video analysis
  const getFighterIds = (video: Video): [string, string] | null => {
    if (!video.ai_analysis) return null;

    const events = Array.isArray(video.ai_analysis)
      ? video.ai_analysis
      : video.ai_analysis.events || [];

    if (events.length === 0) return null;

    // Check if dual perspective (new format)
    if (events[0]?.perspectives) {
      const ids = Object.keys(events[0].perspectives);
      return [ids[0] || '', ids[1] || ''];
    }

    return null;
  };

  // Format fighter label for display
  const formatFighterLabel = (fighterId: string): string => {
    if (!fighterId) return '';
    return fighterId.split('_').map(word => word.toUpperCase()).join(' ').replace(' GI ', ' GI, ');
  };

  // Map fighter ID (gi color) to CSS classes
  const getColorClasses = (fighterId: string): { bg: string; border: string; text: string } => {
    if (!fighterId) return { bg: 'bg-gray-500/20', border: 'border-gray-500', text: 'text-gray-400' };

    const lowerColor = fighterId.toLowerCase();

    // Blue shades
    if (lowerColor.includes('blue')) {
      return { bg: 'bg-blue-500/20', border: 'border-blue-500', text: 'text-blue-400' };
    }
    // White/Light colors
    if (lowerColor.includes('white') || lowerColor.includes('light')) {
      return { bg: 'bg-gray-100/20', border: 'border-gray-200', text: 'text-gray-100' };
    }
    // Black/Dark colors
    if (lowerColor.includes('black') || lowerColor.includes('dark')) {
      return { bg: 'bg-gray-800/20', border: 'border-gray-600', text: 'text-gray-300' };
    }
    // Green shades
    if (lowerColor.includes('green')) {
      return { bg: 'bg-green-500/20', border: 'border-green-500', text: 'text-green-400' };
    }
    // Red shades
    if (lowerColor.includes('red') || lowerColor.includes('pink')) {
      return { bg: 'bg-red-500/20', border: 'border-red-500', text: 'text-red-400' };
    }
    // Purple/Violet shades
    if (lowerColor.includes('purple') || lowerColor.includes('violet')) {
      return { bg: 'bg-purple-500/20', border: 'border-purple-500', text: 'text-purple-400' };
    }
    // Yellow/Gold shades
    if (lowerColor.includes('yellow') || lowerColor.includes('gold')) {
      return { bg: 'bg-yellow-500/20', border: 'border-yellow-500', text: 'text-yellow-400' };
    }
    // Orange shades
    if (lowerColor.includes('orange')) {
      return { bg: 'bg-orange-500/20', border: 'border-orange-500', text: 'text-orange-400' };
    }
    // Brown/Tan shades
    if (lowerColor.includes('brown') || lowerColor.includes('tan')) {
      return { bg: 'bg-amber-700/20', border: 'border-amber-700', text: 'text-amber-600' };
    }

    // Default fallback - use gold theme color
    return { bg: 'bg-[#FFD700]/20', border: 'border-[#FFD700]', text: 'text-[#FFD700]' };
  };

  // Handle fighter selection (toggle on/off)
  const handleFighterSelect = async (videoId: string, fighterId: string, currentSelection?: string) => {
    try {
      // If clicking the same fighter, deselect (send empty string)
      const newSelection = currentSelection === fighterId ? '' : fighterId;
      await videos.selectFighter(videoId, newSelection);
      
      // Refresh video list to show updated selection
      await loadData();
      
      // If video is completed and fighter was just selected (not deselected), award processing XP
      if (newSelection && newSelection !== '') {
        const video = videoList.find(v => v.id === videoId);
        if (video && video.status === 'completed' && video.ai_analysis && !processedVideoIds.has(videoId)) {
          // Only award XP if video belongs to current user
          if (video.user_id && video.user_id === user?.id) {
            try {
              await gamification.updateProcessing(videoId);
              setProcessedVideoIds(prev => new Set(prev).add(videoId));
            } catch (error: any) {
              const errorMessage = error?.message || String(error);
              if (!errorMessage.includes('fighter not selected') && 
                  !errorMessage.includes('already awarded') &&
                  !errorMessage.includes('not completed') &&
                  !errorMessage.includes('Video not found')) {
                console.error('⚠️ Failed to award processing XP:', errorMessage);
              }
            }
          }
        }
      }
    } catch (error: any) {
      console.error('❌ Fighter selection failed:', error);
      alert(`Failed to save fighter selection: ${error.message}`);
    }
  };

  // Handle video deletion
  const handleDeleteVideo = async (videoId: string, videoTitle: string) => {
    if (!confirm(`Delete "${videoTitle}"?\n\nThis cannot be undone.`)) {
      return;
    }

    try {
      await videos.delete(videoId);
      // Refresh video list
      await loadData();
    } catch (error: any) {
      console.error('❌ Delete failed:', error);
      alert(`Failed to delete video: ${error.message}`);
    }
  };

  // Handle video retry
  const handleRetryVideo = async (videoId: string, videoTitle: string) => {
    if (!confirm(`Retry processing "${videoTitle}"?\n\nThis will use 1 credit.`)) {
      return;
    }

    try {
      // Use the API client to call the process endpoint
      await videos.process(videoId);

      // Update the video status to processing
      setVideoList(prev => prev.map(v => 
        v.id === videoId ? { ...v, status: 'processing' } : v
      ));

      alert('Video processing restarted! Check back in 2-3 minutes.');
    } catch (error: any) {
      console.error('❌ Retry failed:', error);
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to retry video processing';
      alert(`Failed to retry video: ${errorMessage}`);
    }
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

      {/* Main Content Area - Starts after sidebar */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto pt-16 lg:pt-0 pb-16 lg:pb-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
            {/* Upload Section */}
            <div className="mb-12 sm:mb-16 flex justify-center">
              <div className="bg-black/40 backdrop-blur-sm border border-[#FFD700]/20 rounded-2xl p-1 md:max-w-2xl w-full shadow-xl">
                <div 
            className={`border-2 border-dashed rounded-xl p-8 sm:p-12 text-center transition-all ${
              isDragging 
                ? 'border-[#FFD700] bg-[#FFD700]/10 scale-[1.02]' 
                : 'border-[#FFD700]/30 hover:border-[#FFD700]/50 hover:bg-[#FFD700]/5'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept="video/*"
              onChange={handleFileUpload}
              multiple
              disabled={uploads.some(u => u.state === 'uploading')}
              className="hidden"
              id="video-upload"
            />
            
            {/* Upload Box - Progress shown in bottom-right global indicator */}
              <label htmlFor="video-upload" className="cursor-pointer inline-block">
                <div className="text-5xl sm:text-6xl mb-6 font-display text-[#FFD700]">+</div>
                <div className="font-display text-xl sm:text-2xl mb-3 text-white">
                {isDragging ? 'DROP VIDEOS HERE' : 'CLICK OR DRAG VIDEOS HERE'}
              </div>
              <div className="text-[#FFD700]/60 text-sm sm:text-base">
                Select up to 3 videos • MP4, MOV up to 2GB each
              </div>
            </label>
          </div>
          </div>
          {(user?.analysis_credits || 0) === 0 && (
            <button
              onClick={() => window.open('https://buy.stripe.com/28E28r58I1hodwY0mbfrW02', '_blank')}
              className="mt-6 w-full p-6 bg-gradient-to-r from-[#FFD700] to-[#FFE135] hover:from-[#FFE135] hover:to-[#FFD700] text-black text-center transition-all cursor-pointer rounded-xl shadow-lg hover:shadow-xl font-semibold"
            >
              <p className="text-lg mb-1 font-bold">
                Upgrade to Pro
              </p>
              <p className="text-base">
                Subscribe: £15/month for 1 hour of footage
              </p>
              <p className="text-sm mt-2 opacity-80">
                ~6-12 rolls per month • Cancel anytime
              </p>
            </button>
          )}
        </div>

            {/* Videos List */}
            <div className="pt-8 sm:pt-12">
              <div className="mb-8">
                <h2 className="text-3xl sm:text-4xl font-bold text-white mb-2 text-center">
                  {user?.is_admin ? 'All Rolls' : 'Your Rolls'}
                </h2>
                <div className="h-1 w-24 bg-gradient-to-r from-[#FFD700] to-transparent mx-auto"></div>
              </div>
          {videoList.length === 0 ? (
            <div className="text-center py-16 sm:py-20">
              <div className="text-6xl mb-4 opacity-50">🎬</div>
              <div className="text-[#FFD700]/60 text-lg sm:text-xl">
                No videos yet. Upload your first roll above!
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-6">
              {videoList.map((video) => {
                const fighterIds = getFighterIds(video);

                return (
                  <div
                    key={video.id}
                    className="bg-black/60 backdrop-blur-sm border border-[#FFD700]/20 rounded-xl overflow-hidden hover:border-[#FFD700]/40 hover:shadow-lg hover:shadow-[#FFD700]/20 transition-all relative group"
                  >
                    {/* Three-dot menu (absolute positioned outside button) */}
                    <div className="absolute top-4 right-4 z-10">
                      <div className="flex items-center gap-2">
                        <div className="relative">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenMenuVideoId(openMenuVideoId === video.id ? null : video.id);
                            }}
                            className="p-2 text-[#FFD700] hover:bg-[#FFD700]/20 rounded-lg transition-all"
                          >
                            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                              <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                            </svg>
                          </button>
                          
                          {/* Dropdown menu */}
                          {openMenuVideoId === video.id && (
                            <div className="absolute right-0 mt-2 bg-black/95 backdrop-blur-lg border border-[#FFD700]/30 rounded-lg shadow-xl min-w-[140px] z-20">
                <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuVideoId(null);
                                  handleDeleteVideo(video.id, video.title);
                                }}
                                className="w-full px-4 py-3 text-left text-red-400 hover:bg-red-900/30 transition-all text-sm flex items-center gap-2"
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                        {/* Status badge */}
                        {video.status === 'failed' ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetryVideo(video.id, video.title);
                            }}
                            className="px-3 py-1.5 text-xs font-medium whitespace-nowrap bg-red-900/30 text-red-400 border border-red-400/50 hover:bg-red-900/50 hover:border-red-400 rounded-lg transition-all cursor-pointer"
                          >
                            Retry
                          </button>
                        ) : (
                          <span
                            className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap rounded-lg ${
                          video.status === 'completed'
                            ? 'bg-[#FFD700]/20 text-[#FFD700] border border-[#FFD700]/50'
                            : video.status === 'processing'
                            ? 'bg-yellow-900/30 text-yellow-400 border border-yellow-400/50 animate-pulse'
                            : video.status === 'uploaded'
                            ? 'bg-blue-900/30 text-blue-400 border border-blue-400/50'
                                : video.status === 'pending'
                                ? 'bg-green-900/30 text-green-400 border border-green-400/50 animate-pulse'
                            : 'bg-gray-800/30 text-gray-400 border border-gray-400/50'
                        }`}
                      >
                            {video.status === 'pending' ? 'Uploading...' : 
                             video.status === 'uploaded' ? 'Processing' : 
                             video.status === 'processing' ? 'Processing' :
                             video.status === 'completed' ? 'Ready' :
                             video.status.charAt(0).toUpperCase() + video.status.slice(1)}
                      </span>
                        )}
                  </div>
                    </div>

                    {/* Main Video Card - Clickable */}
                    <button
                      className="w-full text-left transition-all"
                      onClick={() => router.push(`/videos/${video.id}`)}
                    >
                      {/* Thumbnail */}
                      {video.thumbnail_url ? (
                        <div className="relative w-full aspect-video overflow-hidden bg-black group-hover:scale-[1.02] transition-transform">
                          <img 
                            src={video.thumbnail_url} 
                            alt={video.title}
                            className="w-full h-full object-cover"
                          />
                          {/* Play overlay */}
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/10 transition-all">
                            <div className="w-14 h-14 rounded-full bg-[#FFD700] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                              <svg className="w-6 h-6 text-black ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
                              </svg>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full aspect-video bg-gradient-to-br from-[#FFD700]/10 to-black flex items-center justify-center">
                          <div className="text-5xl opacity-50">🎬</div>
                        </div>
                      )}
                      
                      <div className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="text-base font-semibold text-white truncate flex-1 pr-4 group-hover:text-[#FFD700] transition-colors">{video.title}</h3>
                  </div>
                  {user?.is_admin && video.user_name && (
                    <div className="text-xs text-[#FFD700]/60 mb-2 flex items-center gap-1">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                      </svg>
                      {video.user_name}
                    </div>
                  )}
                  <div className="text-xs text-[#FFD700]/50 mb-2">
                        {new Date(video.created_at).toLocaleString('en-GB', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                          minute: '2-digit'
                    })}
                  </div>
                  {(video.status === 'processing' || video.status === 'uploaded') && (
                    <div className="text-xs text-yellow-400 mb-2 flex items-center gap-1 animate-pulse">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 2a1 1 0 011 1v2.101a7.002 7.002 0 0111.601 2.566 1 1 0 11-1.885.666A5.002 5.002 0 005.999 7H9a1 1 0 010 2H4a1 1 0 01-1-1V3a1 1 0 011-1zm.008 9.057a1 1 0 011.276.61A5.002 5.002 0 0014.001 13H11a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0v-2.101a7.002 7.002 0 01-11.601-2.566 1 1 0 01.61-1.276z" clipRule="evenodd" />
                      </svg>
                      Processing (~2-3 min)
                    </div>
                  )}
                  
                  {/* Final Score & W/L Status */}
                  {video.status === 'completed' && video.ai_analysis && typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) && (video.ai_analysis as any).match_summary && (() => {
                    const matchSummary = (video.ai_analysis as any).match_summary;
                    const finalScores = matchSummary.final_scores || {};
                    const fighterIds = getFighterIds(video);
                    
                    if (!fighterIds) return null;
                    
                    const [fighter1Id, fighter2Id] = fighterIds;
                    const score1 = finalScores[fighter1Id] || 0;
                    const score2 = finalScores[fighter2Id] || 0;
                    const userFighterId = video.user_fighter_id;
                    
                    // Determine W/L/D for user
                    let result = null;
                    let resultColor = '';
                    let resultBg = '';
                    if (userFighterId) {
                      const userScore = finalScores[userFighterId] || 0;
                      const opponentId = userFighterId === fighter1Id ? fighter2Id : fighter1Id;
                      const opponentScore = finalScores[opponentId] || 0;
                      
                      if (userScore > opponentScore) {
                        result = 'W';
                        resultColor = 'text-green-400';
                        resultBg = 'bg-green-900/20 border-green-500';
                      } else if (userScore < opponentScore) {
                        result = 'L';
                        resultColor = 'text-red-400';
                        resultBg = 'bg-red-900/20 border-red-500';
                      } else {
                        result = 'D';
                        resultColor = 'text-yellow-400';
                        resultBg = 'bg-yellow-900/20 border-yellow-500';
                      }
                    }
                    
                    return (
                      <div className="flex items-center gap-3 mb-3 pt-2 border-t border-[#FFD700]/10">
                        <div className="flex-1 text-lg font-semibold text-white">
                          {score1} - {score2}
                        </div>
                        {result && (
                          <div className={`px-3 py-1 rounded-lg border ${resultBg} ${resultColor} text-sm font-semibold`}>
                            {result}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  
                  <div className="text-xs text-[#FFD700] font-medium mt-2 flex items-center gap-1 group-hover:text-[#FFD700] transition-colors">
                    Watch Roll
                    <svg className="w-3 h-3 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                      </div>
                </button>


                    {/* Fighter Selection (only show for completed videos with AI analysis) */}
                    {video.status === 'completed' && fighterIds && (
                      <div className="border-t border-[#FFD700]/20 p-4 bg-black/40">
                        <div className="text-xs font-medium text-[#FFD700]/80 mb-3">
                          Which fighter are you?
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {(() => {
                            const colors0 = getColorClasses(fighterIds[0]);
                            // Get score for this fighter
                            const matchSummary = video.ai_analysis && typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) ? (video.ai_analysis as any).match_summary : null;
                            const score0 = matchSummary?.final_scores?.[fighterIds[0]] || 0;
                            
                            return (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleFighterSelect(video.id, fighterIds[0], video.user_fighter_id);
                                }}
                                className={`px-3 py-2.5 text-xs font-medium rounded-lg transition-all ${
                                  video.user_fighter_id === fighterIds[0]
                                    ? `${colors0.bg} border ${colors0.border} ${colors0.text} shadow-lg`
                                    : `bg-black/60 border border-[#FFD700]/30 text-[#FFD700] hover:border-[#FFD700]/50 hover:bg-black/80`
                                }`}
                              >
                                <div className="truncate flex items-center gap-1">
                                  {video.user_fighter_id === fighterIds[0] && (
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  )}
                                  {formatFighterLabel(fighterIds[0])}
                                </div>
                                <div className="text-sm mt-1 font-semibold">{score0} pts</div>
                              </button>
                            );
                          })()}
                          {(() => {
                            const colors1 = getColorClasses(fighterIds[1]);
                            // Get score for this fighter
                            const matchSummary = video.ai_analysis && typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) ? (video.ai_analysis as any).match_summary : null;
                            const score1 = matchSummary?.final_scores?.[fighterIds[1]] || 0;
                            
                            return (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleFighterSelect(video.id, fighterIds[1], video.user_fighter_id);
                                }}
                                className={`px-3 py-2.5 text-xs font-medium rounded-lg transition-all ${
                                  video.user_fighter_id === fighterIds[1]
                                    ? `${colors1.bg} border ${colors1.border} ${colors1.text} shadow-lg`
                                    : `bg-black/60 border border-[#FFD700]/30 text-[#FFD700] hover:border-[#FFD700]/50 hover:bg-black/80`
                                }`}
                              >
                                <div className="truncate flex items-center gap-1">
                                  {video.user_fighter_id === fighterIds[1] && (
                                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  )}
                                  {formatFighterLabel(fighterIds[1])}
                                </div>
                                <div className="text-sm mt-1 font-semibold">{score1} pts</div>
                              </button>
                            );
                          })()}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
            </div>
          </div>
        </div>
      </div>

      {/* Athlete Identification Notification */}
      {identifyingAthletes && (
        <div className="fixed bottom-8 right-8 z-50">
          <div className="bg-black border-2 border-[#FFD700] p-4 shadow-lg">
            <p className="font-display text-[#FFD700] animate-pulse">
              [IDENTIFYING ATHLETES...] ⏳
            </p>
          </div>
        </div>
      )}

      {/* Athlete Selection Modal */}
      {athleteSelection && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 px-4">
          <div className="bg-black border-4 border-[#FFD700] p-8 max-w-2xl w-full">
            <h2 className="font-display text-2xl text-[#FFD700] mb-6 text-center">
              [WHO ARE YOU IN THIS VIDEO?]
            </h2>
            <p className="text-[#FFD700]/70 text-center mb-6 font-display">
              Select yourself to focus the analysis on your performance:
            </p>
            <div className="space-y-4">
              {athleteSelection.athletes.map((athlete) => (
                <button
                  key={athlete.id}
                  onClick={() => handleAthleteSelect(athlete.description)}
                  className="w-full p-6 bg-black border-2 border-[#FFD700]/50 hover:border-[#FFD700] hover:bg-[#FFD700]/5 text-left transition-all"
                >
                  <div className="font-display text-[#FFD700] mb-2">
                    [ATHLETE {athlete.id}]
                  </div>
                  <div className="text-[#FFD700]/80 leading-relaxed">
                    {athlete.description}
                  </div>
                </button>
              ))}
            </div>
            <button
              onClick={() => setAthleteSelection(null)}
              className="mt-6 w-full p-3 bg-transparent border-2 border-[#FFD700]/30 hover:border-[#FFD700] text-[#FFD700] font-display transition-colors"
            >
              [CANCEL]
            </button>
          </div>
        </div>
      )}
      <BottomNav />
    </div>
  );
}



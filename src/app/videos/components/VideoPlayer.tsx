import { useRef, useEffect, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface VideoPlayerProps {
  videoUrl: string;
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  onSeek: (time: number) => void;
}

export default function VideoPlayer({ 
  videoUrl, 
  currentTime, 
  onTimeUpdate,
  onSeek 
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [videoQuality, setVideoQuality] = useState<'auto' | 'high' | 'medium' | 'low'>('auto');
  const [isMuted, setIsMuted] = useState(false);
  const [hasError, setHasError] = useState(false);
  const hideControlsTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isHoveringRef = useRef(false);

  // Reset error state when videoUrl changes
  useEffect(() => {
    setHasError(false);
  }, [videoUrl]);

  // Sync currentTime prop with video element
  useEffect(() => {
    if (videoRef.current && Math.abs(videoRef.current.currentTime - currentTime) > 0.5) {
      videoRef.current.currentTime = currentTime;
    }
  }, [currentTime]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      onTimeUpdate(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration);
    }
  };

  const handleWaiting = () => {
    setIsBuffering(true);
  };

  const handleCanPlay = () => {
    setIsBuffering(false);
  };

  const handleLoadStart = () => {
    setIsBuffering(true);
  };

  const handleLoadedData = () => {
    setIsBuffering(false);
  };

  const handleError = (e: any) => {
    console.error('❌ Video error:', e);
    console.error('Video src:', videoUrl);
    
    // Try to get more details about the error
    const video = videoRef.current;
    if (video) {
      const error = video.error;
      if (error) {
        console.error('Video error code:', error.code);
        console.error('Video error message:', error.message);
        
        // MEDIA_ERR_SRC_NOT_SUPPORTED (4) - codec or format issue
        if (error.code === 4) {
          console.error('Video format/codec not supported. May need transcoding.');
        }
        // MEDIA_ERR_NETWORK (2) - network issue
        if (error.code === 2) {
          console.error('Network error loading video. Check CORS and connectivity.');
        }
      }
    }
    
    setHasError(true);
    setIsBuffering(false);
  };

  // Apply quality settings to video element
  useEffect(() => {
    if (videoRef.current) {
      const video = videoRef.current;
      
      // Set video attributes based on quality
      switch (videoQuality) {
        case 'high':
          video.style.filter = 'none';
          video.style.imageRendering = 'auto';
          break;
        case 'medium':
          video.style.filter = 'contrast(1.1) saturate(1.1)';
          video.style.imageRendering = 'auto';
          break;
        case 'low':
          video.style.filter = 'contrast(1.2) saturate(1.2) brightness(1.1)';
          video.style.imageRendering = 'pixelated';
          break;
        case 'auto':
        default:
          video.style.filter = 'none';
          video.style.imageRendering = 'auto';
          break;
      }
    }
  }, [videoQuality]);

  const showControlsTemporarily = () => {
    setShowControls(true);
    if (hideControlsTimeoutRef.current) {
      clearTimeout(hideControlsTimeoutRef.current);
    }
    hideControlsTimeoutRef.current = setTimeout(() => {
      if (!isHoveringRef.current) {
        setShowControls(false);
      }
      hideControlsTimeoutRef.current = null;
    }, 1000);
  };

  useEffect(() => {
    return () => {
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
    };
  }, []);

  const jumpToTime = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      onSeek(seconds);
    }
  };

  const togglePlayPause = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
      showControlsTemporarily();
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !videoRef.current.muted;
      setIsMuted(videoRef.current.muted);
    }
  };

  // Detect if device is mobile/touch
  const [isMobile, setIsMobile] = useState(false);
  
  useEffect(() => {
    const checkMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || 
                       ('ontouchstart' in window) || 
                       (navigator.maxTouchPoints > 0);
    setIsMobile(checkMobile);
  }, []);

  const handlePointerEnter = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && !isMobile) {
      isHoveringRef.current = true;
      setShowControls(true);
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
        hideControlsTimeoutRef.current = null;
      }
    }
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && !isMobile) {
      isHoveringRef.current = false;
      setShowControls(false);
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
        hideControlsTimeoutRef.current = null;
      }
    }
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (isMobile) {
      // On mobile, always show controls on tap
      setShowControls(true);
      if (hideControlsTimeoutRef.current) {
        clearTimeout(hideControlsTimeoutRef.current);
      }
      hideControlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3000); // Show for 3 seconds on mobile
    } else {
      showControlsTemporarily();
    }
  };

  const skipBackward = () => jumpToTime(Math.max(0, currentTime - 5));
  const skipForward = () => {
    if (videoRef.current) {
      jumpToTime(Math.min(duration, currentTime + 5));
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = clickX / rect.width;
    const seekTime = percent * duration;
    jumpToTime(seekTime);
  };

  return (
    <div className="space-y-4">
      {/* Video Element - Custom Controls */}
      <div 
        className="relative bg-black rounded-lg overflow-hidden group"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          className="w-full aspect-video object-cover"
          onTimeUpdate={handleTimeUpdate}
          onSeeked={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onWaiting={handleWaiting}
          onCanPlay={handleCanPlay}
          onLoadStart={handleLoadStart}
          onLoadedData={handleLoadedData}
          onError={handleError}
          onClick={togglePlayPause}
          preload="metadata"
          playsInline
          controls={false}
          crossOrigin="anonymous"
          style={{
            WebkitPlaysinline: true,
            playsInline: true,
          } as React.CSSProperties}
        />

        {/* Error Placeholder */}
        {hasError && (
          <div className="absolute inset-0 bg-black flex items-center justify-center p-4">
            <div className="text-center text-white/70 max-w-sm">
              <div className="text-4xl mb-4">⚠️</div>
              <div className="font-display text-base sm:text-lg mb-2">Video failed to load</div>
              <div className="text-xs sm:text-sm text-white/50 mb-4">
                This may be a network or format issue. Try:
              </div>
              <div className="text-xs sm:text-sm text-white/40 space-y-1 text-left">
                <div>• Check your internet connection</div>
                <div>• Try refreshing the page</div>
                <div>• The video may need to be re-uploaded</div>
              </div>
              <button
                onClick={() => {
                  setHasError(false);
                  if (videoRef.current) {
                    videoRef.current.load();
                  }
                }}
                className="mt-4 px-4 py-2 bg-[#FFD700] text-black font-display font-bold text-sm rounded hover:bg-[#FFD700]/80 transition-colors touch-manipulation"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        {/* Buffering Indicator */}
        {isBuffering && !hasError && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
        )}

        {/* Custom Controls Overlay */}
        <div className={`absolute inset-0 pointer-events-none transition-all duration-300 ${showControls ? 'opacity-100' : 'opacity-0'}`}>
          {/* Play/Pause Button - Center */}
          <button
            onClick={togglePlayPause}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto text-white drop-shadow-lg hover:scale-110 transition-transform p-4 touch-manipulation"
            style={{ minWidth: '60px', minHeight: '60px' }}
          >
            {isPlaying ? (
              <div className="flex items-center justify-center gap-1">
                <span className="block w-1.5 h-6 bg-white rounded-sm"></span>
                <span className="block w-1.5 h-6 bg-white rounded-sm"></span>
              </div>
            ) : (
              <div className="w-0 h-0 border-l-[18px] border-l-white border-y-[12px] border-y-transparent ml-1"></div>
            )}
          </button>

          {/* Bottom Controls Bar */}
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4 pointer-events-auto">
            {/* Progress Bar */}
            <div 
              className="w-full h-2 bg-gray-600 rounded-full cursor-pointer mb-3"
              onClick={handleProgressClick}
            >
              <div 
                className="h-full bg-white rounded-full transition-all"
                style={{ width: `${duration > 0 ? (currentTime / duration) * 100 : 0}%` }}
              />
            </div>

            {/* Control Buttons */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 sm:gap-4">
                <button
                  onClick={toggleMute}
                  className="text-white hover:text-gray-300 transition-colors p-2 -m-2 touch-manipulation"
                  title={isMuted ? "Unmute" : "Mute"}
                >
                  {isMuted ? (
                    // Muted icon (speaker with X)
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
                    </svg>
                  ) : (
                    // Unmuted icon (speaker)
                    <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                    </svg>
                  )}
                </button>

                <button
                  onClick={skipBackward}
                  className="text-white hover:text-gray-300 transition-colors text-xs sm:text-sm font-bold p-2 -m-2 touch-manipulation"
                >
                  ← 5s
                </button>

                <button
                  onClick={skipForward}
                  className="text-white hover:text-gray-300 transition-colors text-xs sm:text-sm font-bold p-2 -m-2 touch-manipulation"
                >
                  5s →
                </button>
              </div>

              <div className="flex items-center gap-2 sm:gap-4">
                <div className="text-white text-xs sm:text-sm font-mono">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </div>
                
                {/* Quality Selector - Hidden on mobile */}
                <select
                  value={videoQuality}
                  onChange={(e) => setVideoQuality(e.target.value as any)}
                  className="hidden sm:block bg-black bg-opacity-50 text-white text-xs px-2 py-1 rounded border border-white border-opacity-30"
                >
                  <option value="auto">Auto</option>
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


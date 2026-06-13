'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { videos } from '@/lib/api-client';
import VideoPlayer from '../components/VideoPlayer';
import FighterSelection from '../components/FighterSelection';
import KeyMomentsCarousel from '../components/KeyMomentsCarousel';
import SubmissionsList from '../components/SubmissionsList';
import PositionTimeline from '@/components/PositionTimeline';

export default function VideoPage() {
  const params = useParams();
  const videoId = params.id as string;
  
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [selectedFighterId, setSelectedFighterId] = useState<string | null>(null);
  const [currentMomentIndex, setCurrentMomentIndex] = useState(0);

  useEffect(() => {
    loadVideo();
  }, [videoId]);

  const loadVideo = async () => {
    try {
      const data = await videos.get(videoId);
      setVideo(data);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load video:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-white">Loading...</div>;
  }

  if (!video || video.status !== 'completed') {
    return <div className="p-8 text-white">Video not available</div>;
  }

  const analysis = typeof video.ai_analysis === 'object' && !Array.isArray(video.ai_analysis) 
    ? video.ai_analysis 
    : null;

  if (!analysis) {
    return <div className="p-8 text-white">No analysis available</div>;
  }

  // Extract fighters
  const fighters = Object.entries(analysis.fighter_stats || {}).map(([id, stats]: [string, any]) => ({
    id,
    name: id.replace(/_/g, ' ').toUpperCase(),
    points: stats.total_points || 0,
    submissions: stats.submissions || 0,
    takedowns: stats.takedowns || 0,
    blunders: stats.blunders || 0,
  }));

  // Get selected fighter's data
  const selectedFighter = fighters.find(f => f.id === selectedFighterId);
  const selectedMoments = selectedFighterId ? (analysis.key_moments || [])
    .filter((m: any) => m.fighter === selectedFighterId)
    .slice(0, 4)
    .map((m: any) => ({
      timestamp: m.timestamp,
      title: m.title,
      what_you_did: selectedFighterId ? (m.perspectives?.[selectedFighterId]?.whyBad || 'Error occurred') : 'Error occurred',
      what_to_do_instead: selectedFighterId ? (m.perspectives?.[selectedFighterId]?.betterMove || 'Improve technique') : 'Improve technique',
    })) : [];

  // Get submissions for selected fighter
  const events = analysis.events || [];
  const submissions = selectedFighterId ? events
    .filter((e: any) => e.submission && selectedFighterId && e.perspectives?.[selectedFighterId])
    .map((e: any) => ({
      timestamp: e.timestamp,
      type: e.title,
      completed: true,
    })) : [];

  const jumpToTime = (time: number) => {
    setCurrentTime(time);
  };

  const handleNextMoment = () => {
    setCurrentMomentIndex((prev) => (prev + 1) % selectedMoments.length);
  };

  const handlePrevMoment = () => {
    setCurrentMomentIndex((prev) => (prev - 1 + selectedMoments.length) % selectedMoments.length);
  };

  return (
    <div className="min-h-screen bg-black text-white p-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
          {/* Left: Video Player (60%) */}
          <div className="md:col-span-3 space-y-4">
            <VideoPlayer
              videoUrl={video.video_url}
              currentTime={currentTime}
              onTimeUpdate={setCurrentTime}
              onSeek={jumpToTime}
            />
            
            {selectedFighter && analysis.position_timeline && (
              <PositionTimeline
                data={analysis.position_timeline}
                currentTime={currentTime}
                onSeek={jumpToTime}
              />
            )}
            
            {selectedFighter && submissions.length > 0 && (
              <SubmissionsList
                submissions={submissions}
                onSubmissionClick={jumpToTime}
              />
            )}
          </div>

          {/* Right: Analysis (40%) */}
          <div className="md:col-span-2 space-y-6">
            <FighterSelection
              fighters={fighters}
              selectedFighterId={selectedFighterId}
              onSelect={setSelectedFighterId}
            />

            {selectedFighter && selectedMoments.length > 0 && (
              <>
                <div className="h-px bg-[#FFD700]/30" />
                <KeyMomentsCarousel
                  moments={selectedMoments}
                  currentIndex={currentMomentIndex}
                  onNext={handleNextMoment}
                  onPrev={handlePrevMoment}
                  onMomentClick={jumpToTime}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}



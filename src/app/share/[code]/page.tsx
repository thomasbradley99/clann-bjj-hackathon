'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { videos } from '@/lib/api-client';

function SharePageContent() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const shareCode = params.code as string;
  const isEmbed = searchParams.get('embed') === 'true';
  const isDemo = searchParams.get('demo') === 'true';
  
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Load the shared video
  useEffect(() => {
    const loadSharedVideo = async () => {
      try {
        const data = await videos.getShared(shareCode);
        setVideo(data.video);
      } catch (err: any) {
        setError(err.message || 'Failed to load video');
      } finally {
        setLoading(false);
      }
    };

    loadSharedVideo();
  }, [shareCode]);

  // Redirect to video player with share code when video loads
  useEffect(() => {
    if (video?.id) {
      const params = new URLSearchParams({
        shared: 'true',
        code: shareCode
      });
      if (isEmbed) {
        params.set('embed', 'true');
      }
      if (isDemo) {
        params.set('demo', 'true');
      }
      router.push(`/videos/${video.id}?${params.toString()}`);
    }
  }, [video, shareCode, isEmbed, isDemo, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-[#FFD700] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="font-display text-xl animate-pulse">
            [LOADING SHARED VIDEO...]
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="text-4xl mb-4">❌</div>
          <p className="font-display text-xl">
            {error || 'VIDEO NOT FOUND'}
          </p>
          <Link 
            href="/auth/login"
            className="inline-block px-6 py-3 border-2 border-[#FFD700] hover:bg-[#FFD700] hover:text-black transition-all font-display text-sm mt-4"
          >
            GO TO LOGIN
          </Link>
        </div>
      </div>
    );
  }

  // Show loading state while redirecting
  return null;
}

export default function PublicSharePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-[#FFD700] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="font-display text-xl animate-pulse">
            [LOADING...]
          </p>
        </div>
      </div>
    }>
      <SharePageContent />
    </Suspense>
  );
}


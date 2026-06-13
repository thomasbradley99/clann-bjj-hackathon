'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export default function HomePage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Check if user is logged in
    const token = localStorage.getItem('token');
    if (token) {
      router.replace('/dashboard');
    } else {
      // Redirect to login with pricing tab if needed
      router.replace('/auth/login');
    }
    setIsChecking(false);
  }, [router]);

  if (isChecking) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#FFD700]"></div>
          <p className="mt-4 font-display text-[#FFD700]">LOADING...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-[#FFD700]">
      {/* Hero Section */}
      <div className="border-b-2 border-[#FFD700]/30">
        <div className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <div className="text-center mb-12">
            <h1 className="font-display text-5xl md:text-7xl mb-4">
              CLANN <span className="text-[#FFD700]">JIU-JITSU</span>
            </h1>
            <p className="text-xl md:text-2xl text-[#FFD700]/70 mb-8">
              AI-Powered BJJ Match Analysis
            </p>
            <p className="text-base text-[#FFD700]/70 max-w-2xl mx-auto mb-8">
              Upload your rolls. Get instant AI feedback on positions, techniques, and mistakes.
              Track your progress like a chess player tracks their games.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <button
                onClick={() => router.push('/auth/login')}
                className="px-8 py-4 bg-[#FFD700] hover:bg-[#FFD700]/90 text-black font-display text-lg transition-all"
              >
                GET STARTED FREE
              </button>
              <button
                onClick={() => router.push('/pricing')}
                className="px-8 py-4 border-2 border-[#FFD700] hover:bg-[#FFD700]/20 font-display text-lg transition-all"
              >
                VIEW PRICING
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-6xl mx-auto px-6 py-16">
        <h2 className="font-display text-3xl md:text-4xl text-center mb-12">HOW IT WORKS</h2>

        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <div className="border-2 border-[#FFD700]/30 p-6 text-center">
            <div className="text-5xl mb-4">📹</div>
            <h3 className="font-display text-xl mb-3">1. UPLOAD</h3>
            <p className="text-sm text-[#FFD700]/70">
              Record your sparring session and upload the video. We support MP4, MOV, and most formats.
            </p>
          </div>

          <div className="border-2 border-[#FFD700]/30 p-6 text-center">
            <div className="text-5xl mb-4">🤖</div>
            <h3 className="font-display text-xl mb-3">2. AI ANALYSIS</h3>
            <p className="text-sm text-[#FFD700]/70">
              Our AI identifies every position, transition, submission attempt, and calculates match points.
            </p>
          </div>

          <div className="border-2 border-[#FFD700]/30 p-6 text-center">
            <div className="text-5xl mb-4">📊</div>
            <h3 className="font-display text-xl mb-3">3. IMPROVE</h3>
            <p className="text-sm text-[#FFD700]/70">
              Review your mistakes, track stats over time, and get specific technique recommendations.
            </p>
          </div>
        </div>

        {/* Key Features */}
        <div className="border-t-2 border-[#FFD700]/30 pt-16">
          <h2 className="font-display text-3xl text-center mb-12">FEATURES</h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Position Recognition</h4>
                <p className="text-sm text-[#FFD700]/70">Automatically identifies guard, mount, back control, and 50+ positions</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Match Scoring</h4>
                <p className="text-sm text-[#FFD700]/70">IBJJF-style point calculation for every roll</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Mistake Analysis</h4>
                <p className="text-sm text-[#FFD700]/70">Blunders, mistakes, and inaccuracies like chess analysis</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Technique Library</h4>
                <p className="text-sm text-[#FFD700]/70">Interactive BJJ position map with submissions and transitions</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Progress Tracking</h4>
                <p className="text-sm text-[#FFD700]/70">Win rate, strengths, weaknesses over time</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-green-400 text-xl mt-1">✓</span>
              <div>
                <h4 className="font-display mb-1">Team Gyms</h4>
                <p className="text-sm text-[#FFD700]/70">Share credits with your academy, unlimited members</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Teaser */}
      <div className="border-t-2 border-[#FFD700]/30 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-display text-3xl mb-4">SIMPLE PRICING</h2>
          <p className="text-[#FFD700]/70 mb-8">
            Start with 5 free credits. Then choose individual ($15/month) or gym ($150/month) plans.
          </p>
          <button
            onClick={() => router.push('/pricing')}
            className="px-8 py-4 border-2 border-[#FFD700] hover:bg-[#FFD700]/20 font-display text-lg transition-all"
          >
            SEE FULL PRICING →
          </button>
        </div>
      </div>

      {/* CTA */}
      <div className="border-t-2 border-[#FFD700]/30 py-16">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="font-display text-3xl md:text-4xl mb-4">READY TO LEVEL UP?</h2>
          <p className="text-[#FFD700]/70 mb-8">
            Join hundreds of grapplers analyzing their game with AI
          </p>
          <button
            onClick={() => router.push('/auth/login')}
            className="px-8 py-4 bg-[#FFD700] hover:bg-[#FFD700]/90 text-black font-display text-lg transition-all"
          >
            GET STARTED
          </button>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t-2 border-[#FFD700]/30 py-8">
        <div className="max-w-6xl mx-auto px-6 text-center text-sm text-[#FFD700]/50">
          <p>© 2025 Clann AI. All rights reserved.</p>
        </div>
      </div>
    </div>
  );
}


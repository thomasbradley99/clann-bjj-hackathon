'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { auth, getToken, removeToken } from '@/lib/api-client';
import Sidebar from '@/components/Sidebar';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';

interface User {
  name: string;
  email: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
}

interface Gym {
  id: string;
  name: string;
  inviteCode: string;
  creditsPool: number;
  creditsUsed: number;
  isOwner: boolean;
  memberCount?: number;
}

export default function PricingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await auth.me();
      setUser(userData.user);

      // Load gym data
      const token = getToken();
      if (token) {
        const response = await fetch(`${API_URL}/api/gym/me`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setGym(data.gym);
        }
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
        <div className="font-display text-xl">[LOADING...]</div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black text-[#FFD700] flex overflow-hidden">
      {/* Left Sidebar Navigation - Fixed component */}
      <Sidebar user={user} />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto pt-16 lg:pt-0">
        <div className="max-w-4xl mx-auto px-4 pt-20 pb-4 md:p-8">
          {/* Header */}
          <div className="mb-6">
            <h1 className="font-display text-3xl md:text-4xl mb-2">
              💰 PRICING
            </h1>
            <p className="text-[#FFD700]/70 text-sm md:text-base">
              Simple, transparent pricing for athletes and gyms
            </p>
          </div>

          {/* Current Status */}
          {(user || gym) && (
            <div className="border-2 border-[#FFD700]/50 p-6 bg-[#FFD700]/5 mb-8">
            <h2 className="font-display text-xl mb-4">YOUR CURRENT PLAN</h2>

            {gym ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-lg text-[#FFD700]">{gym.name}</div>
                    <div className="text-sm text-[#FFD700]/70">
                      {gym.isOwner ? '👑 Owner' : '🥋 Member'}
                      {gym.memberCount && ` • ${gym.memberCount} members`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl text-[#FFD700]">{gym.creditsPool - gym.creditsUsed}</div>
                    <div className="text-xs text-[#FFD700]/50">credits left</div>
                  </div>
                </div>
                <div className="pt-3 border-t border-[#FFD700]/30">
                  <div className="text-sm text-[#FFD700]/70">
                    {gym.isOwner ? (
                      <>💡 You own this gym. Manage billing and invite members from the Network page.</>
                    ) : (
                      <>💡 You're a member of this gym. Credits are shared across all members.</>
                    )}
                  </div>
                </div>
              </div>
            ) : user && (user.analysis_credits || 0) > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-lg text-[#FFD700]">Individual Plan</div>
                    <div className="text-sm text-[#FFD700]/70">Personal credits</div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl text-[#FFD700]">{user.analysis_credits}</div>
                    <div className="text-xs text-[#FFD700]/50">credits left</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="font-display text-lg text-[#FFD700]/70 mb-2">No active plan</div>
                <div className="text-sm text-[#FFD700]/50">Choose a plan below to get started</div>
              </div>
            )}
            </div>
          )}

          {/* Pricing Cards */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">

          {/* Individual Plan */}
          <div className="border-2 border-[#FFD700]/50 p-8 bg-black/50">
            <div className="text-sm font-display text-[#FFD700]/70 mb-2">FOR INDIVIDUALS</div>
            <h2 className="font-display text-3xl mb-1">ATHLETE</h2>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="font-display text-5xl text-[#FFD700]">$15</span>
              <span className="text-[#FFD700]/70">/month</span>
            </div>

            <div className="space-y-3 mb-8">
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div>
                  <div className="font-display text-sm">20 Analysis Credits/Month</div>
                  <div className="text-xs text-[#FFD700]/50">~20 videos analyzed (5-10 min each)</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">AI Match Analysis</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Position Recognition</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Technique Suggestions</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Performance Stats</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Video Sharing</div>
              </div>
            </div>

            <button
              onClick={() => window.open('https://buy.stripe.com/28E28r58I1hodwY0mbfrW02', '_blank')}
              className="w-full px-6 py-4 border-2 border-[#FFD700] hover:bg-[#FFD700]/20 font-display text-lg transition-all"
            >
              GET STARTED →
            </button>
          </div>

          {/* Gym Plan */}
          <div className="border-2 border-[#FFD700] p-8 bg-[#FFD700]/5 relative">
            <div className="absolute -top-3 right-4 px-3 py-1 bg-[#FFD700] text-black font-display text-xs">
              BEST VALUE
            </div>
            <div className="text-sm font-display text-[#FFD700]/70 mb-2">FOR GYMS</div>
            <h2 className="font-display text-3xl mb-1">ACADEMY</h2>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="font-display text-5xl text-[#FFD700]">$150</span>
              <span className="text-[#FFD700]/70">/month</span>
            </div>

            <div className="space-y-3 mb-8">
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div>
                  <div className="font-display text-sm">300 Team Credits/Month</div>
                  <div className="text-xs text-[#FFD700]/50">Shared across all members (~300 videos)</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Unlimited Members</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Team Analytics</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Shareable Invite Code</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Member Activity Dashboard</div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-green-400 mt-1">✓</span>
                <div className="font-display text-sm">Everything in Athlete Plan</div>
              </div>
            </div>

            <button
              onClick={() => window.open('https://buy.stripe.com/8x200j30Ae4a9gIb0PfrW03', '_blank')}
              className="w-full px-6 py-4 bg-[#FFD700] hover:bg-[#FFD700]/90 text-black font-display text-lg transition-all"
            >
              GET STARTED →
            </button>
          </div>

          </div>

          {/* FAQ Section */}
        <div className="border-t-2 border-[#FFD700]/30 pt-12">
          <h3 className="font-display text-2xl mb-6">FREQUENTLY ASKED QUESTIONS</h3>

          <div className="space-y-6">
            <div>
              <h4 className="font-display text-lg mb-2 text-[#FFD700]">What's a credit?</h4>
              <p className="text-[#FFD700]/70 text-sm">
                1 credit = 1 video analyzed. Videos can be 5-10 minutes long. Each upload uses 1 credit regardless of length.
              </p>
            </div>

            <div>
              <h4 className="font-display text-lg mb-2 text-[#FFD700]">How does gym billing work?</h4>
              <p className="text-[#FFD700]/70 text-sm">
                When you create a gym, you get 300 shared credits per month. All team members draw from the same pool.
                The gym owner manages billing and can see usage stats.
              </p>
            </div>

            <div>
              <h4 className="font-display text-lg mb-2 text-[#FFD700]">Can I upgrade from Individual to Gym?</h4>
              <p className="text-[#FFD700]/70 text-sm">
                Yes! Create a gym from the Network page and your teammates can join instantly using your invite code.
              </p>
            </div>

            <div>
              <h4 className="font-display text-lg mb-2 text-[#FFD700]">What happens if we run out of credits?</h4>
              <p className="text-[#FFD700]/70 text-sm">
                Your subscription renews monthly. If you need more credits before renewal, contact us for a top-up.
              </p>
            </div>

            <div>
              <h4 className="font-display text-lg mb-2 text-[#FFD700]">Do new users get free credits?</h4>
              <p className="text-[#FFD700]/70 text-sm">
                New users get 5 free credits to try the platform. After that, choose the plan that fits your training.
              </p>
            </div>
          </div>
        </div>

        {/* Contact Section */}
        <div className="border-t-2 border-[#FFD700]/30 mt-12 pt-12 text-center">
          <h3 className="font-display text-2xl mb-3">NEED A CUSTOM PLAN?</h3>
          <p className="text-[#FFD700]/70 mb-6">
            Large academies, associations, or special requirements? Let's talk.
          </p>
          <a
            href="mailto:thomas@clannai.com"
            className="inline-block px-8 py-4 border-2 border-[#FFD700] hover:bg-[#FFD700]/20 font-display transition-all"
          >
            CONTACT US
          </a>
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}

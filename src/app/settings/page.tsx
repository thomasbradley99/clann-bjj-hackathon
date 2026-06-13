'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { removeToken, auth, getToken } from '@/lib/api-client';
import { LogOut, User, Shield, HelpCircle } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';

interface UserData {
  id: string;
  name: string;
  email: string;
  belt_rank?: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
}

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.push('/auth/login');
      return;
    }

    const fetchUser = async () => {
      try {
        const userData = await auth.me();
        setUser(userData);
      } catch (error) {
        console.error('Failed to fetch user:', error);
        removeToken();
        router.push('/auth/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleLogout = () => {
    removeToken();
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-[#FFD700]">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex">
      <Sidebar user={user} />
      <div className="flex-1 lg:ml-64 min-h-screen pb-16 lg:pb-0">
        <div className="p-4 lg:p-8">
          <div className="max-w-2xl mx-auto">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-[#FFD700] mb-2">SETTINGS</h1>
              <p className="text-white/60">Manage your account and preferences</p>
            </div>

            <div className="space-y-4">
          {/* Account Section */}
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <User className="w-5 h-5 text-[#FFD700]" />
              <h2 className="text-xl font-semibold">Account</h2>
            </div>
            <div className="space-y-3">
              <button
                onClick={() => router.push('/athlete')}
                className="w-full text-left px-4 py-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              >
                <div className="font-medium">View Profile</div>
                <div className="text-sm text-white/60">See your athlete profile and stats</div>
              </button>
            </div>
          </div>

          {/* Privacy & Support */}
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-[#FFD700]" />
              <h2 className="text-xl font-semibold">Privacy & Support</h2>
            </div>
            <div className="space-y-3">
              <a
                href="/privacy"
                className="block w-full text-left px-4 py-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              >
                <div className="font-medium">Privacy Policy</div>
                <div className="text-sm text-white/60">How we handle your data</div>
              </a>
              <a
                href="/support"
                className="block w-full text-left px-4 py-3 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" />
                  <div>
                    <div className="font-medium">Support</div>
                    <div className="text-sm text-white/60">Get help and contact us</div>
                  </div>
                </div>
              </a>
            </div>
          </div>

          {/* Logout Section */}
          <div className="bg-white/5 border border-white/10 rounded-lg p-6">
            <div className="flex items-center gap-3 mb-4">
              <LogOut className="w-5 h-5 text-red-400" />
              <h2 className="text-xl font-semibold text-red-400">Sign Out</h2>
            </div>
            <p className="text-white/60 mb-4 text-sm">
              Sign out of your account. You'll need to sign in again to access your videos.
            </p>
            <button
              onClick={handleLogout}
              className="w-full px-4 py-3 bg-red-500/20 hover:bg-red-500/30 border border-red-500/50 text-red-400 rounded-lg transition-colors font-medium"
            >
              Sign Out
            </button>
          </div>
            </div>
          </div>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}


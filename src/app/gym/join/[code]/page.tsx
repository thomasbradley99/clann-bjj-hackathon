'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { getToken } from '@/lib/api-client';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';


export default function JoinGymPage() {
  const router = useRouter();
  const params = useParams();
  const code = params.code as string;
  const [status, setStatus] = useState<'checking' | 'joining' | 'success' | 'error'>('checking');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const token = getToken();
    
    if (!token) {
      // Not logged in → redirect to login with gymCode
      router.push(`/auth/login?gymCode=${code}`);
    } else {
      // Logged in → join gym
      joinGym(token);
    }
  }, [code]);

  async function joinGym(token: string) {
    setStatus('joining');
    
    try {
      const response = await fetch(`${API_URL}/api/gym/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: code })
      });

      const data = await response.json();

      if (response.ok) {
        setStatus('success');
        // Redirect to network after brief success message
        setTimeout(() => {
          router.push('/network?joined=true');
        }, 1500);
      } else {
        setStatus('error');
        setError(data.error || 'Failed to join gym');
      }
    } catch (err) {
      setStatus('error');
      setError('Network error. Please try again.');
    }
  }

  return (
    <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* VCR-style container */}
        <div className="border-2 border-[#FFD700] p-8 bg-black">
          
          {status === 'checking' && (
            <div className="text-center">
              <div className="font-display text-2xl mb-4">🔍 CHECKING...</div>
              <div className="text-sm text-[#FFD700]/70">
                Verifying gym invite code
              </div>
            </div>
          )}

          {status === 'joining' && (
            <div className="text-center">
              <div className="font-display text-2xl mb-4">🥋 JOINING GYM...</div>
              <div className="text-sm text-[#FFD700]/70">
                Adding you to the team
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center">
              <div className="font-display text-2xl mb-4 text-green-500">✓ SUCCESS!</div>
              <div className="text-sm text-[#FFD700]/70 mb-4">
                You've joined the gym
              </div>
              <div className="text-xs text-[#FFD700]/50">
                Redirecting to Network...
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center">
              <div className="font-display text-2xl mb-4 text-red-500">❌ ERROR</div>
              <div className="text-sm text-[#FFD700]/70 mb-6">
                {error}
              </div>
              <button
                onClick={() => router.push('/network')}
                className="px-6 py-3 border border-[#FFD700] hover:bg-[#FFD700]/10 font-display transition-all"
              >
                GO TO NETWORK →
              </button>
            </div>
          )}

        </div>

        {/* Code display */}
        <div className="mt-4 text-center">
          <div className="text-xs text-[#FFD700]/50 font-mono">
            CODE: {code}
          </div>
        </div>
      </div>
    </div>
  );
}


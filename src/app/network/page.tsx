'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { auth, removeToken, videos, getToken } from '@/lib/api-client';
import Sidebar from '@/components/Sidebar';
import BottomNav from '@/components/BottomNav';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';

interface User {
  name: string;
  email: string;
  belt_rank?: string;
  analysis_credits?: number;
  monthly_usage_seconds?: number;
}

interface Video {
  id: string;
  title: string;
  status: string;
  duration_seconds?: number;
  created_at: string;
  share_code: string;
  ai_analysis?: any;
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

interface GymMember {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  videoCount: number;
}

function NetworkContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const justJoined = searchParams.get('joined') === 'true';
  
  const [user, setUser] = useState<User | null>(null);
  const [videoList, setVideoList] = useState<Video[]>([]);
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);
  const [shareEmails, setShareEmails] = useState<{ [videoId: string]: string }>({});
  const [sharePhones, setSharePhones] = useState<{ [videoId: string]: string }>({});
  const [sendingShare, setSendingShare] = useState<{ [videoId: string]: boolean }>({});
  const [sendingPhone, setSendingPhone] = useState<{ [videoId: string]: boolean }>({});
  const [shareSuccess, setShareSuccess] = useState<{ [videoId: string]: string }>({});
  const [phoneSuccess, setPhoneSuccess] = useState<{ [videoId: string]: string }>({});
  const [copiedVideo, setCopiedVideo] = useState<string | null>(null);
  
  // Gym modals
  const [showCreateGym, setShowCreateGym] = useState(false);
  const [showJoinGym, setShowJoinGym] = useState(false);
  const [gymName, setGymName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [gymLoading, setGymLoading] = useState(false);
  const [gymError, setGymError] = useState('');
  const [justJoinedAlert, setJustJoinedAlert] = useState(justJoined);
  const [copiedInviteCode, setCopiedInviteCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  
  // Gym members (owner only)
  const [showMembers, setShowMembers] = useState(false);
  const [members, setMembers] = useState<GymMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);


  useEffect(() => {
    loadData();
    if (justJoinedAlert) {
      setTimeout(() => setJustJoinedAlert(false), 3000);
    }
  }, []);

  const loadData = async () => {
    try {
      const [userData, videosData] = await Promise.all([
        auth.me(),
        videos.list(),
      ]);
      setUser(userData.user);
      // Only show completed videos
      const completedVideos = videosData.videos.filter((v: Video) => v.status === 'completed');
      setVideoList(completedVideos);
      
      // Load gym data
      await loadGymData();
    } catch (error) {
      console.error('Failed to load data:', error);
      router.push('/auth/login');
    } finally {
      setLoading(false);
    }
  };

  const loadGymData = async () => {
    try {
      const token = getToken();
      if (!token) return;
      
      const response = await fetch(`${API_URL}/api/gym/me`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setGym(data.gym);
      }
    } catch (error) {
      console.error('Failed to load gym:', error);
    }
  };

  const handleCreateGym = async () => {
    if (!gymName.trim()) {
      setGymError('Please enter a gym name');
      return;
    }
    
    setGymLoading(true);
    setGymError('');
    
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/gym/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ gymName })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setGym(data.gym);
        setShowCreateGym(false);
        setGymName('');
      } else {
        setGymError(data.error || 'Failed to create gym');
      }
    } catch (error) {
      setGymError('Network error. Please try again.');
    } finally {
      setGymLoading(false);
    }
  };

  const handleJoinGym = async () => {
    if (!joinCode.trim()) {
      setGymError('Please enter an invite code');
      return;
    }
    
    setGymLoading(true);
    setGymError('');
    
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/gym/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: joinCode })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setGym(data.gym);
        setShowJoinGym(false);
        setJoinCode('');
        setJustJoinedAlert(true);
        setTimeout(() => setJustJoinedAlert(false), 3000);
      } else {
        setGymError(data.error || 'Failed to join gym');
      }
    } catch (error) {
      setGymError('Network error. Please try again.');
    } finally {
      setGymLoading(false);
    }
  };

  const handleLeaveGym = async () => {
    if (!confirm('Are you sure you want to leave this gym?')) return;
    
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/gym/leave`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        setGym(null);
      }
    } catch (error) {
      console.error('Failed to leave gym:', error);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!gym) return;
    const link = `${window.location.origin}/gym/join/${gym.inviteCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedInviteLink(true);
      setTimeout(() => setCopiedInviteLink(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  const loadGymMembers = async () => {
    if (!gym || !gym.isOwner) return;
    
    setLoadingMembers(true);
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/gym/${gym.id}/members`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.ok) {
        const data = await response.json();
        setMembers(data.members || []);
      }
    } catch (error) {
      console.error('Failed to load members:', error);
    } finally {
      setLoadingMembers(false);
    }
  };

  const toggleShowMembers = () => {
    if (!showMembers && members.length === 0) {
      loadGymMembers();
    }
    setShowMembers(!showMembers);
  };

  const handleShareEmail = async (videoId: string) => {
    const email = shareEmails[videoId]?.trim();
    if (!email || !email.includes('@')) {
      setShareSuccess({ ...shareSuccess, [videoId]: '❌ Please enter a valid email' });
      setTimeout(() => {
        setShareSuccess({ ...shareSuccess, [videoId]: '' });
      }, 3000);
      return;
    }

    setSendingShare({ ...sendingShare, [videoId]: true });

    try {
      await videos.share(videoId, { recipientEmail: email });
      setShareSuccess({ ...shareSuccess, [videoId]: `✓ Shared with ${email}` });
      setShareEmails({ ...shareEmails, [videoId]: '' });
      
      setTimeout(() => {
        setShareSuccess({ ...shareSuccess, [videoId]: '' });
      }, 3000);
    } catch (error: any) {
      console.error('Failed to share:', error);
      setShareSuccess({ ...shareSuccess, [videoId]: `❌ ${error.message || 'Failed to send'}` });
      setTimeout(() => {
        setShareSuccess({ ...shareSuccess, [videoId]: '' });
      }, 3000);
    } finally {
      setSendingShare({ ...sendingShare, [videoId]: false });
    }
  };

  const handleSharePhone = async (videoId: string) => {
    const phone = sharePhones[videoId]?.trim();
    if (!phone) {
      setPhoneSuccess({ ...phoneSuccess, [videoId]: '❌ Please enter a phone number' });
      setTimeout(() => {
        setPhoneSuccess({ ...phoneSuccess, [videoId]: '' });
      }, 3000);
      return;
    }

    setSendingPhone({ ...sendingPhone, [videoId]: true });

    try {
      await videos.sharePhone(videoId, { recipientPhone: phone });
      setPhoneSuccess({ ...phoneSuccess, [videoId]: `✓ SMS sent to ${phone}` });
      setSharePhones({ ...sharePhones, [videoId]: '' });
      
      setTimeout(() => {
        setPhoneSuccess({ ...phoneSuccess, [videoId]: '' });
      }, 3000);
    } catch (error: any) {
      console.error('Failed to share via SMS:', error);
      setPhoneSuccess({ ...phoneSuccess, [videoId]: `❌ ${error.message || 'Failed to send'}` });
      setTimeout(() => {
        setPhoneSuccess({ ...phoneSuccess, [videoId]: '' });
      }, 3000);
    } finally {
      setSendingPhone({ ...sendingPhone, [videoId]: false });
    }
  };

  const handleCopyLink = async (shareCode: string, videoId: string) => {
    if (!shareCode) return;
    const link = `${window.location.origin}/share/${shareCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedVideo(videoId);
      setTimeout(() => {
        setCopiedVideo(null);
      }, 1500);
    } catch (error) {
      console.error('Failed to copy:', error);
      setShareSuccess({ ...shareSuccess, [videoId]: '❌ Failed to copy' });
      setTimeout(() => {
        setShareSuccess({ ...shareSuccess, [videoId]: '' });
      }, 2000);
    }
  };

  const formatDuration = (seconds?: number) => {
    if (!seconds) return '0m 0s';
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const countEvents = (aiAnalysis: any) => {
    if (!aiAnalysis) return 0;
    if (Array.isArray(aiAnalysis)) return aiAnalysis.length;
    if (aiAnalysis.events && Array.isArray(aiAnalysis.events)) return aiAnalysis.events.length;
    return 0;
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
        <div className="flex-1 overflow-y-auto pt-16 lg:pt-0 pb-16 lg:pb-0">
        <div className="max-w-4xl mx-auto px-4 pt-6 pb-4 md:p-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="font-display text-3xl md:text-4xl mb-2 text-[#FFD700]">
              Network
            </h1>
            <p className="text-white/60 text-sm">
              Manage your gym and team
            </p>
          </div>


            {/* Success Alert */}
            {justJoinedAlert && (
              <div className="mb-4 p-4 bg-green-500/20 border border-green-500 text-green-400 font-display text-sm">
                ✓ Successfully joined {gym?.name}!
              </div>
            )}

            {gym ? (
              // User is in a gym - SIMPLIFIED
              <div className="space-y-6">
                {/* Gym Header */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-display text-2xl text-[#FFD700]">{gym.name}</h2>
                    <span className="text-sm text-white/60">
                      {gym.isOwner ? 'Owner' : 'Member'}
                    </span>
                  </div>
                  {gym.memberCount && (
                    <p className="text-sm text-white/50">{gym.memberCount} members</p>
                  )}
                </div>

                {/* Credits - SIMPLIFIED */}
                <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                  <div className="flex items-baseline justify-between mb-3">
                    <span className="text-sm text-white/70">Credits Remaining</span>
                    <span className="font-display text-3xl text-[#FFD700] font-bold">
                      {gym.creditsPool - gym.creditsUsed}
                    </span>
                  </div>
                  <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-[#FFD700] transition-all duration-500"
                      style={{ width: `${((gym.creditsPool - gym.creditsUsed) / gym.creditsPool) * 100}%` }}
                    />
                  </div>
                  <p className="text-xs text-white/40 text-right">
                    {gym.creditsUsed} / {gym.creditsPool} used
                  </p>
                </div>

                {/* Invite Section - OWNER ONLY */}
                {gym.isOwner && (
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4">
                    <p className="text-sm text-white/70 mb-3">Invite Code</p>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(gym.inviteCode);
                        setCopiedInviteCode(true);
                        setTimeout(() => setCopiedInviteCode(false), 2000);
                      }}
                      className={`w-full px-4 py-3 font-mono text-lg font-bold text-center rounded transition-all ${
                        copiedInviteCode
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-white/10 text-[#FFD700] hover:bg-white/15'
                      }`}
                    >
                      {copiedInviteCode ? '✓ Copied!' : gym.inviteCode}
                    </button>
                    <button
                      onClick={handleCopyInviteLink}
                      className="mt-2 text-xs text-white/50 hover:text-white/70 underline"
                    >
                      {copiedInviteLink ? 'Link copied!' : 'Copy full link'}
                    </button>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  {gym.isOwner ? (
                    <button
                      onClick={toggleShowMembers}
                      className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/15 border border-white/20 rounded text-sm transition-all touch-manipulation"
                    >
                      {showMembers ? 'Hide' : 'View'} Members ({gym.memberCount || 0})
                    </button>
                  ) : (
                    <button
                      onClick={handleLeaveGym}
                      className="flex-1 px-4 py-3 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 rounded text-sm transition-all touch-manipulation"
                    >
                      Leave Gym
                    </button>
                  )}
                </div>

                {/* Members List (Owner Only) */}
                {gym.isOwner && showMembers && (
                  <div className="bg-white/5 border border-white/10 rounded-lg p-4 space-y-3">
                    {loadingMembers ? (
                      <div className="text-center py-4 text-white/50">Loading...</div>
                    ) : members.length === 0 ? (
                      <div className="text-center py-4 text-white/50">No members yet</div>
                    ) : (
                      <>
                        {members.map((member) => (
                          <div 
                            key={member.id}
                            className="flex items-center justify-between p-3 bg-black/30 rounded"
                          >
                            <div>
                              <div className="text-sm font-medium text-white">{member.name}</div>
                              <div className="text-xs text-white/40">{member.email}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-sm text-white/70">{member.videoCount} videos</div>
                              <div className="text-xs text-white/40">
                                {new Date(member.joinedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                              </div>
                            </div>
                          </div>
                        ))}
                        <div className="pt-3 border-t border-white/10 flex justify-between text-sm">
                          <span className="text-white/60">Total Videos</span>
                          <span className="text-[#FFD700] font-medium">
                            {members.reduce((sum, m) => sum + (m.videoCount || 0), 0)}
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              // User not in a gym - SIMPLIFIED
              <div className="bg-white/5 border border-white/10 rounded-lg p-8 text-center">
                <h3 className="font-display text-xl mb-2 text-white">No Gym Yet</h3>
                <p className="text-white/60 mb-6 text-sm">
                  Create or join a gym to share credits with your team
                </p>

                <div className="flex gap-3 max-w-md mx-auto mb-4">
                  <button
                    onClick={() => setShowCreateGym(true)}
                    className="flex-1 px-4 py-3 bg-[#FFD700] text-black font-display text-sm font-medium rounded hover:bg-[#FFD700]/90 transition-all touch-manipulation"
                  >
                    Create Gym
                  </button>
                  <button
                    onClick={() => setShowJoinGym(true)}
                    className="flex-1 px-4 py-3 bg-white/10 hover:bg-white/15 border border-white/20 text-white font-display text-sm rounded transition-all touch-manipulation"
                  >
                    Join Gym
                  </button>
                </div>

                <button
                  onClick={() => router.push('/pricing')}
                  className="text-xs text-white/50 hover:text-white/70 underline"
                >
                  View Pricing
                </button>
              </div>
            )}
          </div>

          {/* Share Your Rolls Section */}
          <div className="mb-8 pt-8 border-t border-white/10">
            <h2 className="font-display text-xl mb-4 text-white">Share Your Rolls</h2>

            {videoList.length === 0 ? (
              <div className="bg-white/5 border border-white/10 rounded-lg p-8 text-center">
                <p className="text-white/60 mb-4 text-sm">
                  No completed videos yet. Upload and analyze a roll to share it.
                </p>
                <button
                  onClick={() => router.push('/dashboard')}
                  className="px-6 py-3 bg-[#FFD700] text-black font-display text-sm font-medium rounded hover:bg-[#FFD700]/90 transition-all touch-manipulation"
                >
                  Go to Rolls
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {videoList.map((video) => (
                  <div
                    key={video.id}
                    className="bg-white/5 border border-white/10 rounded-lg p-4 hover:bg-white/10 transition-all"
                  >
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex-1 min-w-[200px]">
                        <h3 className="font-display text-base mb-1 text-white">{video.title}</h3>
                        <p className="text-sm text-white/50">
                          {formatDuration(video.duration_seconds)} • {countEvents(video.ai_analysis)} events • {formatDate(video.created_at)}
                        </p>
                      </div>

                      <button
                        onClick={() => handleCopyLink(video.share_code, video.id)}
                        className={`px-4 py-2 rounded text-sm font-medium transition-all touch-manipulation ${
                          copiedVideo === video.id
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-white/10 hover:bg-white/15 text-white'
                        }`}
                      >
                        {copiedVideo === video.id ? 'Copied!' : 'Copy Link'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Gym Modal */}
      {showCreateGym && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-black border-2 border-[#FFD700] p-4 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="font-display text-xl sm:text-2xl mb-4 text-white">Create Gym</h2>
            
            {gymError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-400 text-sm">
                {gymError}
              </div>
            )}

            <div className="mb-4">
              <label className="font-display text-sm text-[#FFD700]/70 block mb-2">
                GYM NAME:
              </label>
              <input
                type="text"
                value={gymName}
                onChange={(e) => setGymName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateGym();
                }}
                placeholder="Enter gym name..."
                className="w-full px-4 py-3 bg-black border border-[#FFD700]/30 text-[#FFD700] font-display focus:border-[#FFD700] focus:outline-none"
                disabled={gymLoading}
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowCreateGym(false);
                  setGymName('');
                  setGymError('');
                }}
                className="flex-1 px-4 py-3 sm:py-4 border border-[#FFD700]/30 hover:border-[#FFD700] font-display text-sm sm:text-base transition-all touch-manipulation"
                disabled={gymLoading}
              >
                CANCEL
              </button>
              <button
                onClick={handleCreateGym}
                disabled={gymLoading || !gymName.trim()}
                className="flex-1 px-4 py-3 sm:py-4 border-2 border-[#FFD700] bg-[#FFD700]/10 hover:bg-[#FFD700]/20 font-display text-sm sm:text-base transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              >
                {gymLoading ? 'CREATING...' : 'CREATE'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Join Gym Modal */}
      {showJoinGym && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
          <div className="bg-black border-2 border-[#FFD700] p-4 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="font-display text-xl sm:text-2xl mb-4 text-white">Join Gym</h2>
            
            {gymError && (
              <div className="mb-4 p-3 bg-red-500/20 border border-red-500 text-red-400 text-sm">
                {gymError}
              </div>
            )}

            <div className="mb-4">
              <label className="font-display text-sm text-[#FFD700]/70 block mb-2">
                INVITE CODE:
              </label>
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleJoinGym();
                }}
                placeholder="Enter gym code..."
                className="w-full px-4 py-3 bg-black border border-[#FFD700]/30 text-[#FFD700] font-mono text-lg tracking-widest focus:border-[#FFD700] focus:outline-none uppercase"
                disabled={gymLoading}
                autoFocus
              />
              <p className="text-xs text-[#FFD700]/50 mt-2">
                Ask your gym owner for the invite code (e.g., NEWSCHOOL)
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowJoinGym(false);
                  setJoinCode('');
                  setGymError('');
                }}
                className="flex-1 px-4 py-3 sm:py-4 border border-[#FFD700]/30 hover:border-[#FFD700] font-display text-sm sm:text-base transition-all touch-manipulation"
                disabled={gymLoading}
              >
                CANCEL
              </button>
              <button
                onClick={handleJoinGym}
                disabled={gymLoading || !joinCode.trim()}
                className="flex-1 px-4 py-3 sm:py-4 border-2 border-[#FFD700] bg-[#FFD700]/10 hover:bg-[#FFD700]/20 font-display text-sm sm:text-base transition-all disabled:opacity-50 disabled:cursor-not-allowed touch-manipulation"
              >
                {gymLoading ? 'JOINING...' : 'JOIN'}
              </button>
            </div>
          </div>
        </div>
      )}
      <BottomNav />
    </div>
  );
}

export default function NetworkPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#FFD700]"></div>
          <p className="mt-4 font-display text-[#FFD700]">LOADING...</p>
        </div>
      </div>
    }>
      <NetworkContent />
    </Suspense>
  );
}

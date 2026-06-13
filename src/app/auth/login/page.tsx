'use client';

import { useState, useEffect, useRef, useCallback, FormEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Menu, X } from 'lucide-react';
import { auth, videos, setToken, getToken } from '@/lib/api-client';
import { trackEvent, identifyUser } from '@/lib/posthog';

type TabType = 'login' | 'demo' | 'theory' | 'pricing';

const DEMO_VIDEO_SHARE_CODE = '16ae56f6';
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gymCode = searchParams.get('gymCode');
  const shareCode = searchParams.get('shareCode');
  const redirectPath = searchParams.get('redirect');
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const demoIframeRef = useRef<HTMLIFrameElement>(null);
  const [currentSection, setCurrentSection] = useState(0);
  const [demoIframeHeight, setDemoIframeHeight] = useState(820);
  const sections = ['login', 'demo', 'theory', 'pricing'] as const;
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Scroll to section - simple scroll to top of section (window scroll)
  const scrollToSection = useCallback((index: number) => {
    const allSections = document.querySelectorAll('section');
    if (index >= allSections.length) return;

    const targetSection = allSections[index] as HTMLElement;
    const sectionTop = targetSection.getBoundingClientRect().top + window.scrollY;
    
    window.scrollTo({
      top: Math.max(0, sectionTop - 20), // 20px offset from top
      behavior: 'smooth'
    });
  }, []);

  // Handle scroll detection for active section highlighting (window scroll)
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const viewportHeight = window.innerHeight;
      
      // Simple section detection - just find which section is most visible
      const allSections = document.querySelectorAll('section');
      let mostVisibleSection = 0;
      let maxVisibility = 0;

      allSections.forEach((section, index) => {
        const rect = section.getBoundingClientRect();
        const sectionTop = rect.top + scrollTop;
        const sectionBottom = sectionTop + rect.height;
        
        // Calculate how much of section is visible in viewport
        const visibleTop = Math.max(scrollTop, sectionTop);
        const visibleBottom = Math.min(scrollTop + viewportHeight, sectionBottom);
        const visibleHeight = Math.max(0, visibleBottom - visibleTop);
        const visibility = visibleHeight / viewportHeight;
        
        if (visibility > maxVisibility) {
          maxVisibility = visibility;
          mostVisibleSection = index;
        }
      });

      setCurrentSection(mostVisibleSection);
    };
    
    window.addEventListener('scroll', handleScroll, { passive: true });
    // Initial check
    handleScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' && currentSection > 0) {
        e.preventDefault();
        scrollToSection(currentSection - 1);
      } else if (e.key === 'ArrowDown' && currentSection < sections.length - 1) {
        e.preventDefault();
        scrollToSection(currentSection + 1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentSection, scrollToSection]);

  // Keep demo iframe sized to embedded page content
  useEffect(() => {
    const handleIframeResize = (event: MessageEvent) => {
      if (event.data?.type !== 'resize' || event.data?.source !== 'video') return;
      if (event.source !== demoIframeRef.current?.contentWindow) return;
      const nextHeight = Number(event.data.height);
      if (!Number.isFinite(nextHeight)) return;
      setDemoIframeHeight(Math.min(Math.max(nextHeight, 680), 1500));
    };

    window.addEventListener('message', handleIframeResize);
    return () => window.removeEventListener('message', handleIframeResize);
  }, []);

  // Auto-join gym after successful auth
  const autoJoinGym = async (token: string) => {
    if (!gymCode) return false;
    
    try {
      const response = await fetch(`${API_URL}/api/gym/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode: gymCode })
      });
      
      return response.ok;
    } catch (err) {
      console.error('Auto-join gym failed:', err);
      return false;
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await auth.login({ email, password });
      setToken(response.token);
      
      // Track login
      identifyUser(response.user.id, {
        email: response.user.email,
        name: response.user.name
      });
      trackEvent('user_login', { method: 'email' });
      
      // Auto-join gym if code provided
      if (gymCode) {
        await autoJoinGym(response.token);
        router.push('/network?joined=true');
      } else if (shareCode) {
        // Claim shared video if share code provided
        try {
          await videos.claim(shareCode);
          // Redirect to the video page or dashboard
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.push('/dashboard');
          }
        } catch (err) {
          console.error('Failed to claim video:', err);
          // Still redirect even if claim fails
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.push('/dashboard');
          }
        }
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Login failed');
      trackEvent('login_failed', { error: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    
    setLoading(true);

    try {
      const response = await auth.signup({ email, password, name });
      setToken(response.token);
      
      // Track signup
      identifyUser(response.user.id, {
        email: response.user.email,
        name: response.user.name
      });
      trackEvent('user_signup', { method: 'email' });
      
      // Auto-join gym if code provided
      if (gymCode) {
        await autoJoinGym(response.token);
        router.push('/network?joined=true');
      } else if (shareCode) {
        // Claim shared video if share code provided
        try {
          await videos.claim(shareCode);
          // Redirect to the video page or dashboard
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.push('/dashboard');
          }
        } catch (err) {
          console.error('Failed to claim video:', err);
          // Still redirect even if claim fails
          if (redirectPath) {
            router.push(redirectPath);
          } else {
            router.push('/dashboard');
          }
        }
      } else {
        router.push('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed');
      trackEvent('signup_failed', { error: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-[#FFD700] flex flex-col overflow-x-hidden">
      {/* Mobile Header with Hamburger */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-lg border-b-2 border-[#FFD700]/30 px-4 py-3 flex items-center justify-between">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 text-[#FFD700] hover:bg-[#FFD700]/10 rounded transition-colors"
          aria-label="Menu"
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
        <h1 className="font-display text-lg text-[#FFD700] tracking-wider">
          CLANN JIU-JITSU
        </h1>
        <div className="w-10" /> {/* Spacer for centering */}
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-40 bg-black/95 backdrop-blur-lg pointer-events-auto"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div className="h-full flex flex-col items-center justify-center gap-6 px-8">
          <button
              onClick={() => {
                scrollToSection(0);
                setMobileMenuOpen(false);
              }}
              className={`w-full max-w-xs px-6 py-4 font-display text-lg border-2 transition-colors ${
              currentSection === 0
                ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold'
                  : 'bg-black text-[#FFD700] border-[#FFD700]/30'
            }`}
          >
                  Login
          </button>
          <button
              onClick={() => {
                scrollToSection(1);
                setMobileMenuOpen(false);
              }}
              className={`w-full max-w-xs px-6 py-4 font-display text-lg border-2 transition-colors ${
              currentSection === 1
                ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold'
                  : 'bg-black text-[#FFD700] border-[#FFD700]/30'
            }`}
          >
                  Demo
          </button>
          <button
              onClick={() => {
                scrollToSection(2);
                setMobileMenuOpen(false);
              }}
              className={`w-full max-w-xs px-6 py-4 font-display text-lg border-2 transition-colors ${
              currentSection === 2
                ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold'
                  : 'bg-black text-[#FFD700] border-[#FFD700]/30'
            }`}
          >
                  Theory
          </button>
          <button
              onClick={() => {
                scrollToSection(3);
                setMobileMenuOpen(false);
              }}
              className={`w-full max-w-xs px-6 py-4 font-display text-lg border-2 transition-colors ${
              currentSection === 3
                ? 'bg-[#FFD700] text-black border-[#FFD700] font-bold'
                  : 'bg-black text-[#FFD700] border-[#FFD700]/30'
            }`}
          >
                  Pricing
          </button>
        </div>
        </div>
      )}

      {/* Main Content - Full Width */}
      <div className="flex-1 pt-14 lg:pt-0">
        {/* Content Container */}
        <div
          ref={scrollContainerRef}
          className="w-full pb-20 lg:pb-0 snap-y snap-mandatory"
        >
        {/* LOGIN SECTION */}
        <section
          className="w-full lg:min-h-screen snap-start flex items-center justify-center py-3 sm:py-4 px-4 lg:px-0 pb-20 lg:pb-8"
        >
                <div className="w-full max-w-md">
                  <div className="text-center mb-3 lg:mb-6 space-y-2 lg:space-y-4">
          <div className="flex justify-center">
            <img
              src="/jujisu-icon.png"
              alt="Clann Jiu-Jitsu"
              className="w-20 h-20 sm:w-24 sm:h-24 lg:w-32 lg:h-32 pixelated"
            />
          </div>
                    <div className="border-b-2 border-[#FFD700]/30 pb-2 lg:pb-4">
            <h1 className="font-display text-base sm:text-lg lg:text-2xl text-[#FFD700] mb-1 tracking-wider">
                        CLANN JIU-JITSU
            </h1>
                      <h2 className="font-display text-sm sm:text-base lg:text-xl text-[#FFD700]/70 mb-0.5 lg:mb-1">
                              {isRegisterMode ? 'Create Account' : 'System Login'}
                      </h2>
                      <p className="text-[#FFD700]/50 font-display text-xs">
                              {isRegisterMode ? 'Enter your details' : 'Enter your credentials'}
                      </p>
          </div>
        </div>

                  <form onSubmit={isRegisterMode ? handleRegister : handleSubmit} className="space-y-2.5 lg:space-y-4 relative z-10 pointer-events-auto">
          {error && (
                      <div className="bg-red-900/20 border-2 border-red-500 text-red-300 px-3 py-2 font-display text-xs">
                             {error}
            </div>
          )}

                    <div className="space-y-2.5">
                      {isRegisterMode && (
                        <div>
                          <label htmlFor="name" className="block text-sm font-display mb-1.5 text-[#FFD700]">
                            NAME:
                          </label>
                          <input
                            id="name"
                            type="text"
                            autoComplete="name"
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2.5 text-sm bg-black border-2 border-[#FFD700]/30 focus:border-[#FFD700] text-[#FFD700] font-display outline-none"
                            placeholder="YOUR NAME"
                          />
                        </div>
                      )}

            <div>
                        <label htmlFor="email" className="block text-sm font-display mb-1.5 text-[#FFD700]">
                EMAIL ADDRESS:
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                          className="w-full px-3 py-2.5 text-sm bg-black border-2 border-[#FFD700]/30 focus:border-[#FFD700] text-[#FFD700] font-display outline-none"
                placeholder="USER@SYSTEM.COM"
              />
            </div>

            <div>
                        <label htmlFor="password" className="block text-sm font-display mb-1.5 text-[#FFD700]">
                PASSWORD:
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                            autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2.5 pr-10 text-sm bg-black border-2 border-[#FFD700]/30 focus:border-[#FFD700] text-[#FFD700] font-display outline-none"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#FFD700]/50 hover:text-[#FFD700] transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

                      {isRegisterMode && (
                        <div>
                          <label htmlFor="confirm-password" className="block text-sm font-display mb-1.5 text-[#FFD700]">
                            CONFIRM PASSWORD:
                          </label>
                          <input
                            id="confirm-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-3 py-2.5 text-sm bg-black border-2 border-[#FFD700]/30 focus:border-[#FFD700] text-[#FFD700] font-display outline-none"
                            placeholder="••••••••"
                          />
                        </div>
                      )}
          </div>

          {/* Terms & Privacy Agreement - Only show for registration */}
          {isRegisterMode && (
            <div className="flex items-start space-x-2 p-2.5 bg-[#FFD700]/5 border border-[#FFD700]/20">
              <input
                type="checkbox"
                id="terms"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-[#FFD700] bg-black border-2 border-[#FFD700]/50 focus:border-[#FFD700] focus:ring-2 focus:ring-[#FFD700]/20 rounded-sm cursor-pointer"
              />
              <label htmlFor="terms" className="text-xs sm:text-sm text-[#FFD700]/80 font-display leading-relaxed cursor-pointer">
                I agree to the <a href="/privacy" target="_blank" className="text-[#FFD700] underline hover:text-[#FFD700]/80 transition-colors">Privacy Policy</a> and <a href="/terms" target="_blank" className="text-[#FFD700] underline hover:text-[#FFD700]/80 transition-colors">Terms & Conditions</a>
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={loading || (isRegisterMode && !acceptTerms)}
                      className="w-full py-2.5 lg:py-3.5 text-sm lg:text-lg bg-black border-2 border-[#FFD700] text-[#FFD700] hover:bg-[#FFD700] hover:text-black disabled:border-[#FFD700]/30 disabled:text-[#FFD700]/30 font-display transition-colors min-h-[44px] relative z-10 pointer-events-auto touch-manipulation"
          >
                              {loading
                                ? (isRegisterMode ? 'Creating Account...' : 'Logging In...')
                                : (isRegisterMode ? 'Create Account' : 'Login')
                              }
          </button>

                    <div className="border-t border-[#FFD700]/20 pt-2">
                      {isRegisterMode ? (
                        <button 
                          type="button"
                          onClick={() => setIsRegisterMode(false)}
                          className="w-full py-2 text-xs lg:text-sm bg-black border-2 border-[#FFD700]/50 text-[#FFD700] hover:border-[#FFD700] hover:bg-[#FFD700]/10 font-display transition-colors min-h-[40px]"
                        >
                                 Back to Login
                        </button>
                      ) : (
                        <button 
                          type="button"
                          onClick={() => setIsRegisterMode(true)}
                          className="w-full py-2 text-xs lg:text-sm bg-black border-2 border-[#FFD700]/50 text-[#FFD700] hover:border-[#FFD700] hover:bg-[#FFD700]/10 font-display transition-colors min-h-[40px]"
                        >
                                 New User? Create Account
                        </button>
                      )}
                    </div>
                  </form>

                  {/* Footer Links */}
                  <div className="mt-3 pt-2 border-t border-[#FFD700]/20 text-center">
                    <p className="text-[10px] lg:text-xs text-[#FFD700]/60 font-display">
                      <a href="/privacy" target="_blank" className="hover:text-[#FFD700] underline transition-colors">Privacy Policy</a>
                      {' • '}
                      <a href="/terms" target="_blank" className="hover:text-[#FFD700] underline transition-colors">Terms & Conditions</a>
                      {' • '}
                      <a href="/support" target="_blank" className="hover:text-[#FFD700] underline transition-colors">Support</a>
                    </p>
                  </div>
                </div>
        </section>

        {/* DEMO SECTION */}
        <section className="w-full snap-start bg-black py-3 lg:py-8">
          <div className="text-center mb-4">
            <h2 className="text-white font-display text-2xl md:text-4xl font-bold tracking-wider">
              DEMO
            </h2>
          </div>
          <div className="w-full max-w-4xl mx-auto px-4">
            <iframe
              ref={demoIframeRef}
              id="demo-iframe"
              src={`/share/${DEMO_VIDEO_SHARE_CODE}?embed=true&demo=true`}
              className="w-full"
              style={{ border: 'none', height: `${demoIframeHeight}px`, minHeight: '680px', maxHeight: '1500px' }}
              title="Demo Video Analysis"
            />
          </div>
        </section>

        {/* THEORY SECTION */}
        <section className="w-full snap-start bg-black py-3 lg:py-8">
          <div className="text-center mb-4">
            <h2 className="text-white font-display text-2xl md:text-4xl font-bold tracking-wider">
              THEORY
            </h2>
          </div>
          <div className="w-full max-w-4xl mx-auto px-4">
            <iframe
              id="theory-iframe"
              src="/theory/mapA2?embed=true"
              className="w-full"
              style={{ border: 'none', height: '65svh', minHeight: '380px', maxHeight: '680px' }}
              title="BJJ Theory Map"
            />
          </div>
        </section>

        {/* PRICING SECTION */}
        <section className="w-full snap-start py-3 lg:py-8 px-4 pb-20 lg:pb-12">
          <div className="w-full max-w-4xl mx-auto">
            <div className="text-center mb-4 lg:mb-6">
              <h2 className="text-[#FFD700] font-display text-2xl md:text-4xl font-bold tracking-wider mb-2">
              PRICING
            </h2>
                    <p className="text-[#FFD700]/70 mb-2">Simple, transparent pricing for athletes and gyms</p>
                    <p className="text-[#FFD700]/50 text-sm">Start with 5 free credits • 1 credit = 1 video analysis</p>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    {/* Individual Plan */}
                    <div className="border-2 border-[#FFD700]/50 p-8 bg-black/50">
                      <div className="text-sm font-display text-[#FFD700]/70 mb-2">FOR INDIVIDUALS</div>
                      <h3 className="font-display text-3xl mb-1">ATHLETE</h3>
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
                        onClick={() => {
                          scrollToSection(0);
                          setIsRegisterMode(true);
                        }}
                        className="w-full px-6 py-4 border-2 border-[#FFD700] hover:bg-[#FFD700]/20 font-display text-lg transition-all relative z-10 pointer-events-auto touch-manipulation"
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
                      <h3 className="font-display text-3xl mb-1">ACADEMY</h3>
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
                          <div className="font-display text-sm">Priority Support</div>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          scrollToSection(0);
                          setIsRegisterMode(true);
                        }}
                        className="w-full px-6 py-4 bg-[#FFD700] hover:bg-[#FFD700]/90 text-black font-display text-lg transition-all relative z-10 pointer-events-auto touch-manipulation"
                      >
                        GET STARTED →
                      </button>
                    </div>
                  </div>

                  <div className="mt-8 text-center text-sm text-[#FFD700]/50">
                    <p>✓ Cancel anytime • ✓ No hidden fees • ✓ Secure payment via Stripe</p>
                  </div>
          </div>
        </section>
      </div>
      </div>

      {/* Bottom Tab Navigation - Mobile Only */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-black/95 backdrop-blur-lg border-t-2 border-[#FFD700]/30 safe-area-inset-bottom pointer-events-auto">
        <div className="flex items-center justify-around h-16 px-2">
          <button
            onClick={() => scrollToSection(0)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors pointer-events-auto touch-manipulation ${
              currentSection === 0
                ? 'text-[#FFD700]'
                : 'text-[#FFD700]/60 active:text-[#FFD700]'
            }`}
          >
            <span className="text-xs font-display font-medium">Login</span>
          </button>
          <button
            onClick={() => scrollToSection(1)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors pointer-events-auto touch-manipulation ${
              currentSection === 1
                ? 'text-[#FFD700]'
                : 'text-[#FFD700]/60 active:text-[#FFD700]'
            }`}
          >
            <span className="text-xs font-display font-medium">Demo</span>
          </button>
        <button
            onClick={() => scrollToSection(2)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors pointer-events-auto touch-manipulation ${
              currentSection === 2
                ? 'text-[#FFD700]'
                : 'text-[#FFD700]/60 active:text-[#FFD700]'
            }`}
          >
            <span className="text-xs font-display font-medium">Theory</span>
        </button>
        <button
            onClick={() => scrollToSection(3)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 h-full transition-colors pointer-events-auto touch-manipulation ${
              currentSection === 3
                ? 'text-[#FFD700]'
                : 'text-[#FFD700]/60 active:text-[#FFD700]'
            }`}
          >
            <span className="text-xs font-display font-medium">Pricing</span>
        </button>
        </div>
      </nav>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-[#FFD700]"></div>
          <p className="mt-4 font-display text-[#FFD700]">LOADING...</p>
        </div>
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}

let posthogInstance: any = null;
let posthogInitialized = false;

async function getPostHog() {
  if (typeof window === 'undefined') return null;
  if (!posthogInstance) {
    const posthog = await import('posthog-js');
    posthogInstance = posthog.default;
  }
  return posthogInstance;
}

export async function initPostHog() {
  if (typeof window !== 'undefined' && !posthogInitialized) {
    const posthog = await getPostHog();
    if (posthog && !posthog.__loaded) {
      const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
      if (!key) return;
      posthog.init(key, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
        loaded: (ph: any) => {
          if (process.env.NODE_ENV === 'development') {
            console.log('📊 PostHog initialized');
          }
        },
        capture_pageview: true, // Automatic page view tracking
        capture_pageleave: true, // Track when users leave
        autocapture: true, // Auto-track clicks, form submissions
      });
      posthogInitialized = true;
    }
  }
}

// Track custom events
export async function trackEvent(eventName: string, properties?: Record<string, any>) {
  if (typeof window !== 'undefined') {
    const posthog = await getPostHog();
    if (posthog) {
      posthog.capture(eventName, properties);
    }
  }
}

// Identify user
export async function identifyUser(userId: string, properties?: Record<string, any>) {
  if (typeof window !== 'undefined') {
    const posthog = await getPostHog();
    if (posthog) {
      posthog.identify(userId, properties);
    }
  }
}


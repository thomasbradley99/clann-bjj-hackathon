'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [posthog, setPosthog] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('posthog-js').then((ph) => {
        setPosthog(ph.default);
      });
    }
  }, []);

  useEffect(() => {
    if (pathname && posthog && typeof window !== 'undefined') {
      const url = window.origin + pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');
      console.log('📊 PostHog pageview:', url);
      posthog.capture('$pageview', {
        $current_url: url,
      });
    }
  }, [pathname, searchParams, posthog]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  const [posthog, setPosthog] = useState<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      import('posthog-js').then((ph) => {
        const posthogInstance = ph.default;
        const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
        if (key && !posthogInstance.__loaded) {
          posthogInstance.init(key, {
            api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
            person_profiles: 'identified_only',
            capture_pageview: false, // Manual tracking
            capture_pageleave: true,
            autocapture: true,
            loaded: () => {
              console.log('✅ PostHog initialized successfully');
            },
          });
        }
        setPosthog(posthogInstance);
      });
    }
  }, []);

  return (
    <>
      <Suspense fallback={null}>
        <PostHogPageView />
      </Suspense>
      {children}
    </>
  );
}


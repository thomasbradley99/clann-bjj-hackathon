'use client';

import { useEffect, useState } from 'react';
import './globals.css';
import { UploadProvider } from '@/contexts/UploadContext';
import { GlobalUploadIndicator } from '@/components/GlobalUploadIndicator';
import { PostHogProvider } from '@/providers/posthog';
import { PWAInstallPrompt } from '@/components/PWAInstallPrompt';
import { GamificationProvider } from '@/contexts/GamificationContext';
import { GamificationToast } from '@/components/GamificationToast';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [isEmbed, setIsEmbed] = useState(false);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    setIsEmbed(urlParams.get('embed') === 'true');
  }, []);

  // If embed mode, skip the VCR frame and just render content
  if (isEmbed) {
    return (
      <html lang="en">
        <head>
          <title>Clann Jiu-Jitsu - AI BJJ Video Analysis</title>
          <meta name="description" content="Upload your BJJ training videos and get instant AI analysis with timestamped events, position breakdowns, and technique identification." />
          <link rel="icon" href="/jujisu-icon.png" />
          <link rel="manifest" href="/manifest.json" />
          <meta name="theme-color" content="#000080" />
          <meta name="mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
          <meta name="apple-mobile-web-app-title" content="Clann BJJ" />
          <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        </head>
        <body className="bg-black min-h-screen">
          <PostHogProvider>
            <GamificationProvider>
              <UploadProvider>
                {children}
                <GamificationToast />
              </UploadProvider>
            </GamificationProvider>
          </PostHogProvider>
        </body>
      </html>
    );
  }

  return (
    <html lang="en">
      <head>
        <title>Clann Jiu-Jitsu - AI BJJ Video Analysis</title>
        <meta name="description" content="Upload your BJJ training videos and get instant AI analysis with timestamped events, position breakdowns, and technique identification." />
        <link rel="icon" href="/jujisu-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#000080" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Clann BJJ" />
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5, user-scalable=yes" />
      </head>
      <body className="bg-black min-h-screen">
        <PostHogProvider>
          <UploadProvider>
            {children}
            <GlobalUploadIndicator />
            <PWAInstallPrompt />
          </UploadProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}


'use client';

import { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Listen for the beforeinstallprompt event
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      setDeferredPrompt(promptEvent);
      
      // Don't show immediately - wait for user to interact with the app
      setTimeout(() => {
        // Check if user has dismissed before
        const dismissed = localStorage.getItem('pwa-install-dismissed');
        if (!dismissed) {
          setShowPrompt(true);
        }
      }, 10000); // Show after 10 seconds
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Check if already installed
    if (window.matchMedia('(display-mode: standalone)').matches) {
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    localStorage.setItem('pwa-install-dismissed', 'true');
    setShowPrompt(false);
  };

  if (!showPrompt || !deferredPrompt) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 bg-[#C0C0C0] border-t-4 border-l-4 border-[#F5F5DC] border-b-4 border-r-4 border-gray-500 shadow-2xl z-50 p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-[#000080] flex items-center justify-center text-2xl">
            🥋
          </div>
          <div>
            <h3 className="font-bold text-sm">Install Clann BJJ</h3>
            <p className="text-xs text-gray-700">Add to your home screen</p>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="text-gray-700 hover:text-black"
          aria-label="Dismiss"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <p className="text-sm mb-4 text-gray-800">
        Install the app for faster access and offline viewing of your videos.
      </p>

      <div className="flex gap-2">
        <button
          onClick={handleInstall}
          className="flex-1 bg-[#000080] text-white px-4 py-2 border-t-2 border-l-2 border-[#4169E1] border-b-2 border-r-2 border-[#00004D] hover:bg-[#00006B] flex items-center justify-center gap-2 font-bold text-sm"
        >
          <Download className="w-4 h-4" />
          Install
        </button>
        <button
          onClick={handleDismiss}
          className="px-4 py-2 bg-[#C0C0C0] border-t-2 border-l-2 border-white border-b-2 border-r-2 border-gray-600 hover:bg-[#B0B0B0] font-bold text-sm"
        >
          Not Now
        </button>
      </div>
    </div>
  );
}



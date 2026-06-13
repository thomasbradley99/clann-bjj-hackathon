'use client';

import { WifiOff } from 'lucide-react';

export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-[#C0C0C0] border-t-4 border-l-4 border-[#F5F5DC] border-b-4 border-r-4 border-gray-500 shadow-2xl p-8 max-w-md w-full">
        <div className="text-center">
          <div className="w-20 h-20 bg-[#000080] mx-auto flex items-center justify-center mb-4">
            <WifiOff className="w-10 h-10 text-white" />
          </div>
          
          <h1 className="text-2xl font-bold mb-2">You're Offline</h1>
          <p className="text-gray-700 mb-6">
            It looks like you've lost your internet connection. Some features may be limited.
          </p>

          <div className="bg-white border-2 border-gray-400 p-4 mb-6 text-left">
            <h2 className="font-bold mb-2 text-sm">Available Offline:</h2>
            <ul className="text-sm space-y-1 text-gray-700">
              <li>• View previously loaded videos</li>
              <li>• Browse cached analysis</li>
              <li>• Access downloaded content</li>
            </ul>
          </div>

          <div className="bg-yellow-100 border-2 border-yellow-600 p-4 mb-6 text-left">
            <h2 className="font-bold mb-2 text-sm">Requires Connection:</h2>
            <ul className="text-sm space-y-1 text-gray-700">
              <li>• Upload new videos</li>
              <li>• Process video analysis</li>
              <li>• Sync with cloud</li>
            </ul>
          </div>

          <button
            onClick={() => window.location.reload()}
            className="w-full bg-[#000080] text-white px-6 py-3 border-t-2 border-l-2 border-[#4169E1] border-b-2 border-r-2 border-[#00004D] hover:bg-[#00006B] font-bold"
          >
            Try Again
          </button>
        </div>
      </div>
    </div>
  );
}



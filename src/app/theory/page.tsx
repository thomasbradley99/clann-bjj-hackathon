'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function TheoryRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to mapA2 (symmetrical map)
    router.push('/theory/mapA2');
  }, [router]);

  return (
    <div className="min-h-screen bg-black text-[#FFD700] flex items-center justify-center">
      <div className="font-display text-xl text-[#FFD700]/50">
        [LOADING MAP...]
        </div>
    </div>
  );
}

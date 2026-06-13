'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Video, User, Users, Map } from 'lucide-react';

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const menuItems = [
    {
      label: 'Rolls',
      icon: Video,
      path: '/dashboard',
      active: pathname === '/dashboard',
    },
    {
      label: 'Network',
      icon: Users,
      path: '/network',
      active: pathname === '/network',
    },
    {
      label: 'Map',
      icon: Map,
      path: '/theory/mapA2',
      active: pathname === '/theory/mapA2',
    },
    {
      label: 'Athlete',
      icon: User,
      path: '/athlete',
      active: pathname === '/athlete',
    },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-[100] bg-black/95 backdrop-blur-lg border-t border-white/10 safe-area-inset-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.path}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors ${
                item.active
                  ? 'text-[#FFD700]'
                  : 'text-white/60 active:text-white'
              }`}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}


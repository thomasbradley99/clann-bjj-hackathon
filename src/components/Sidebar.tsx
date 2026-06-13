'use client';

import { useRouter, usePathname } from 'next/navigation';
import { removeToken } from '@/lib/api-client';
import { Video, User, Users, Map, LogOut } from 'lucide-react';

interface SidebarProps {
  user?: {
    name?: string;
    analysis_credits?: number;
    monthly_usage_seconds?: number;
    belt_rank?: string;
  } | null;
}

export default function Sidebar({ user }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    removeToken();
    router.push('/auth/login');
  };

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
    <>
      {/* Sidebar - Desktop only */}
      <div className="hidden lg:flex w-64 bg-black/90 backdrop-blur-lg border-r border-white/10 min-h-screen flex flex-col">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <h1 className="text-lg font-medium text-white">
          CLANN <span className="text-[#FFD700]">JIU-JITSU</span>
        </h1>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
            <User className="w-5 h-5 text-white/60" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {user?.name || 'User'}
            </p>
            {user?.belt_rank ? (
              <p className="text-xs text-white/60 truncate">{user.belt_rank.toUpperCase()} BELT</p>
            ) : (
              <p className="text-xs text-white/60 truncate">[{user?.analysis_credits || 0}] CREDITS</p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.path}>
                <button
                  onClick={() => {
                    router.push(item.path);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                    item.active
                      ? 'bg-[#FFD700]/15 text-[#FFD700] shadow-lg'
                      : 'text-white/60 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-white/60 hover:bg-white/10 hover:text-white transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
    </>
  );
}

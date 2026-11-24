'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Megaphone,
  Search,
  Layers,
  Palette,
  ImageIcon,
  Images,
  Pin,
  Calendar,
  BarChart3,
  Chrome,
  HardDrive,
  Sheet,
  Cpu,
  Users,
  Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Campaigns', href: '/dashboard/campaigns', icon: Megaphone },
  { label: 'Keyword Research', href: '/dashboard/research', icon: Search },
  { label: 'Pinterest Boards', href: '/dashboard/boards', icon: Layers },
  { label: 'Prompt Studio', href: '/dashboard/prompts', icon: Palette },
  { label: 'Image Generation', href: '/dashboard/generation', icon: ImageIcon },
  { label: 'Image Library', href: '/dashboard/images', icon: Images },
  { label: 'Pins', href: '/dashboard/pins', icon: Pin },
  { label: 'Publishing Calendar', href: '/dashboard/publishing', icon: Calendar },
  { label: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
  { label: 'Chrome Extension', href: '/dashboard/extension', icon: Chrome },
  { label: 'Google Drive', href: '/dashboard/drive', icon: HardDrive },
  { label: 'Google Sheets', href: '/dashboard/sheets', icon: Sheet },
  { label: 'AI Providers', href: '/dashboard/providers', icon: Cpu },
  { label: 'Pinterest Accounts', href: '/dashboard/accounts', icon: Users },
  { label: 'Settings', href: '/dashboard/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="flex h-screen w-56 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex h-14 items-center border-b border-sidebar-border px-4">
        <Link href="/dashboard" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground">
            PE
          </div>
          <span className="text-sm font-semibold text-sidebar-foreground">
            Pinterest Engine
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-2">
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href));
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'mx-2 flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors',
                isActive
                  ? 'bg-sidebar-accent font-medium text-sidebar-foreground'
                  : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}

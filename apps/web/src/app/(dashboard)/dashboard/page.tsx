'use client';

import {
  Megaphone,
  Search,
  ImageIcon,
  Pin,
  Calendar,
  CheckCircle,
  AlertCircle,
  HardDrive,
} from 'lucide-react';

const stats = [
  { label: 'Active Campaigns', value: '0', icon: Megaphone, color: 'text-primary' },
  { label: 'Researched Keywords', value: '0', icon: Search, color: 'text-blue-500' },
  { label: 'Generated Images', value: '0', icon: ImageIcon, color: 'text-purple-500' },
  { label: 'Awaiting Approval', value: '0', icon: Pin, color: 'text-warning' },
  { label: 'Scheduled', value: '0', icon: Calendar, color: 'text-cyan-500' },
  { label: 'Published', value: '0', icon: CheckCircle, color: 'text-success' },
  { label: 'Failed', value: '0', icon: AlertCircle, color: 'text-destructive' },
  { label: 'Drive Storage', value: '--', icon: HardDrive, color: 'text-muted-foreground' },
];

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pinterest Engine dashboard
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-lg border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 ${stat.color}`} />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <div className="mt-2 text-2xl font-semibold text-card-foreground">
                {stat.value}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-border bg-card p-6">
        <h2 className="text-sm font-medium text-card-foreground">
          Getting Started
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Create your first campaign to begin automating Pinterest marketing.
          Enter a keyword, destination URL, and select your image prompt templates.
        </p>
        <div className="mt-4">
          <a
            href="/dashboard/campaigns"
            className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Create Campaign
          </a>
        </div>
      </div>
    </div>
  );
}

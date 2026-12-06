'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  BarChart3,
  TrendingUp,
  Eye,
  Bookmark,
  MousePointerClick,
  ExternalLink,
  Loader2,
  AlertCircle,
  Layers,
  Target,
  Clock,
  Activity,
} from 'lucide-react';

interface Overview {
  campaigns: number;
  keywords: number;
  pins: number;
  published: number;
  queued: number;
  failed: number;
  accounts: number;
  boards: number;
}

interface PinPerformance {
  totals: { impressions: number; saves: number; pinClicks: number; outboundClicks: number };
  daily: { date: string; impressions: number; saves: number; pinClicks: number; outboundClicks: number }[];
  topPins: { pinId: number; title: string; impressions: number; saves: number; pinClicks: number; outboundClicks: number }[];
  days: number;
}

interface CampaignStat {
  id: number;
  name: string;
  status: string;
  primaryKeyword: string;
  keywords: number;
  pins: number;
  published: number;
  createdAt: string;
}

interface KeywordInsights {
  total: number;
  qualified: number;
  primary: number;
  intentBreakdown: Record<string, number>;
  sourceBreakdown: Record<string, number>;
  topKeywords: { id: number; keyword: string; intent: string | null; relevanceScore: number | null; opportunityScore: number | null; isPrimary: boolean; isQualified: boolean }[];
}

interface ActivityItem {
  id: number;
  action: string;
  status: string;
  pinTitle: string;
  publishMethod: string;
  details: any;
  createdAt: string;
}

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [performance, setPerformance] = useState<PinPerformance | null>(null);
  const [campaigns, setCampaigns] = useState<CampaignStat[]>([]);
  const [keywords, setKeywords] = useState<KeywordInsights | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<'overview' | 'performance' | 'campaigns' | 'keywords' | 'activity'>('overview');

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [ov, perf, camp, kw, act] = await Promise.all([
        api.get<Overview>('/analytics/overview'),
        api.get<PinPerformance>('/analytics/pin-performance'),
        api.get<CampaignStat[]>('/analytics/campaigns'),
        api.get<KeywordInsights>('/analytics/keywords'),
        api.get<ActivityItem[]>('/analytics/activity?limit=20'),
      ]);
      setOverview(ov);
      setPerformance(perf);
      setCampaigns(camp);
      setKeywords(kw);
      setActivity(act);
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const tabs = [
    { key: 'overview' as const, label: 'Overview', icon: BarChart3 },
    { key: 'performance' as const, label: 'Performance', icon: TrendingUp },
    { key: 'campaigns' as const, label: 'Campaigns', icon: Layers },
    { key: 'keywords' as const, label: 'Keywords', icon: Target },
    { key: 'activity' as const, label: 'Activity', icon: Activity },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Analytics</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pinterest performance metrics and insights
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-lg bg-muted p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex shrink-0 items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && overview && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard label="Campaigns" value={overview.campaigns} icon={Layers} />
            <MetricCard label="Keywords" value={overview.keywords} icon={Target} />
            <MetricCard label="Pins" value={overview.pins} icon={BarChart3} />
            <MetricCard label="Published" value={overview.published} color="green" icon={TrendingUp} />
            <MetricCard label="Queued" value={overview.queued} color="blue" icon={Clock} />
            <MetricCard label="Failed" value={overview.failed} color="red" icon={AlertCircle} />
            <MetricCard label="Accounts" value={overview.accounts} icon={Layers} />
            <MetricCard label="Boards" value={overview.boards} icon={Layers} />
          </div>

          {overview.pins > 0 && (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-2 text-sm font-medium">Publishing Success Rate</h3>
              <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-green-500 transition-all"
                  style={{
                    width: `${overview.pins > 0 ? Math.round((overview.published / overview.pins) * 100) : 0}%`,
                  }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {overview.published} of {overview.pins} pins published (
                {overview.pins > 0 ? Math.round((overview.published / overview.pins) * 100) : 0}%)
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'performance' && performance && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <MetricCard label="Impressions" value={performance.totals.impressions} icon={Eye} />
            <MetricCard label="Saves" value={performance.totals.saves} icon={Bookmark} />
            <MetricCard label="Pin Clicks" value={performance.totals.pinClicks} icon={MousePointerClick} />
            <MetricCard label="Outbound Clicks" value={performance.totals.outboundClicks} icon={ExternalLink} />
          </div>

          {performance.daily.length > 0 ? (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Daily Performance ({performance.days} days)</h3>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 pr-3">Date</th>
                      <th className="pb-2 pr-3 text-right">Impressions</th>
                      <th className="pb-2 pr-3 text-right">Saves</th>
                      <th className="pb-2 pr-3 text-right">Clicks</th>
                      <th className="pb-2 text-right">Outbound</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performance.daily.map((d) => (
                      <tr key={d.date} className="border-b border-border/50">
                        <td className="py-2 pr-3">{d.date}</td>
                        <td className="py-2 pr-3 text-right">{d.impressions.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">{d.saves.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">{d.pinClicks.toLocaleString()}</td>
                        <td className="py-2 text-right">{d.outboundClicks.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <EmptyState text="No performance data yet. Analytics populate once pins are published and tracked." />
          )}

          {performance.topPins.length > 0 && (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Top Performing Pins</h3>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 pr-3">Pin</th>
                      <th className="pb-2 pr-3 text-right">Impressions</th>
                      <th className="pb-2 pr-3 text-right">Saves</th>
                      <th className="pb-2 pr-3 text-right">Clicks</th>
                      <th className="pb-2 text-right">Outbound</th>
                    </tr>
                  </thead>
                  <tbody>
                    {performance.topPins.map((p) => (
                      <tr key={p.pinId} className="border-b border-border/50">
                        <td className="max-w-[200px] truncate py-2 pr-3 font-medium">{p.title}</td>
                        <td className="py-2 pr-3 text-right">{p.impressions.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">{p.saves.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-right">{p.pinClicks.toLocaleString()}</td>
                        <td className="py-2 text-right">{p.outboundClicks.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'campaigns' && (
        <div className="space-y-3">
          {campaigns.length === 0 ? (
            <EmptyState text="No campaigns yet. Create a campaign to start tracking." />
          ) : (
            campaigns.map((c) => (
              <div key={c.id} className="rounded-lg border border-border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-xs text-muted-foreground">{c.primaryKeyword}</p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      c.status === 'active'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : c.status === 'draft'
                          ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                          : 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-4 text-center text-xs">
                  <div>
                    <p className="text-lg font-semibold">{c.keywords}</p>
                    <p className="text-muted-foreground">Keywords</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{c.pins}</p>
                    <p className="text-muted-foreground">Pins</p>
                  </div>
                  <div>
                    <p className="text-lg font-semibold">{c.published}</p>
                    <p className="text-muted-foreground">Published</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'keywords' && keywords && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <MetricCard label="Total Keywords" value={keywords.total} icon={Target} />
            <MetricCard label="Qualified" value={keywords.qualified} color="green" icon={Target} />
            <MetricCard label="Primary" value={keywords.primary} color="blue" icon={Target} />
          </div>

          {Object.keys(keywords.intentBreakdown).length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border p-4">
                <h3 className="mb-3 text-sm font-medium">Intent Breakdown</h3>
                <div className="space-y-2">
                  {Object.entries(keywords.intentBreakdown).map(([intent, count]) => (
                    <div key={intent} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{intent}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${keywords.total > 0 ? (count / keywords.total) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-lg border border-border p-4">
                <h3 className="mb-3 text-sm font-medium">Source Breakdown</h3>
                <div className="space-y-2">
                  {Object.entries(keywords.sourceBreakdown).map(([source, count]) => (
                    <div key={source} className="flex items-center justify-between text-sm">
                      <span className="capitalize">{source}</span>
                      <div className="flex items-center gap-2">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-blue-500"
                            style={{ width: `${keywords.total > 0 ? (count / keywords.total) * 100 : 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground">{count}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {keywords.topKeywords.length > 0 ? (
            <div className="rounded-lg border border-border p-4">
              <h3 className="mb-3 text-sm font-medium">Top Keywords</h3>
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="pb-2 pr-3">Keyword</th>
                      <th className="pb-2 pr-3">Intent</th>
                      <th className="pb-2 pr-3 text-right">Relevance</th>
                      <th className="pb-2 pr-3 text-right">Opportunity</th>
                      <th className="pb-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {keywords.topKeywords.map((k) => (
                      <tr key={k.id} className="border-b border-border/50">
                        <td className="max-w-[200px] truncate py-2 pr-3">{k.keyword}</td>
                        <td className="py-2 pr-3 capitalize">{k.intent || '-'}</td>
                        <td className="py-2 pr-3 text-right">{k.relevanceScore?.toFixed(1) ?? '-'}</td>
                        <td className="py-2 pr-3 text-right">{k.opportunityScore?.toFixed(1) ?? '-'}</td>
                        <td className="py-2 text-center">
                          {k.isQualified ? (
                            <span className="rounded-full bg-green-100 px-2 py-0.5 text-green-700 dark:bg-green-900 dark:text-green-300">Q</span>
                          ) : (
                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-gray-500 dark:bg-gray-800 dark:text-gray-400">P</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <EmptyState text="No keywords tracked yet." />
          )}
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="space-y-3">
          {activity.length === 0 ? (
            <EmptyState text="No publishing activity yet." />
          ) : (
            <div className="rounded-lg border border-border">
              {activity.map((a, i) => (
                <div
                  key={a.id}
                  className={`flex items-center gap-3 px-4 py-3 ${
                    i < activity.length - 1 ? 'border-b border-border/50' : ''
                  }`}
                >
                  <div
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      a.status === 'success' ? 'bg-green-500' : a.status === 'failure' ? 'bg-red-500' : 'bg-gray-400'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      <span className="font-medium">{a.pinTitle}</span>
                      <span className="text-muted-foreground"> - {a.action}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.publishMethod} - {new Date(a.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      a.status === 'success'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : a.status === 'failure'
                          ? 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetricCard({
  label,
  value,
  color,
  icon: Icon,
}: {
  label: string;
  value: number;
  color?: string;
  icon: any;
}) {
  const colorClasses =
    color === 'green'
      ? 'text-green-600 dark:text-green-400'
      : color === 'red'
        ? 'text-red-600 dark:text-red-400'
        : color === 'blue'
          ? 'text-blue-600 dark:text-blue-400'
          : 'text-foreground';

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex items-center gap-2">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      <p className={`mt-1 text-2xl font-semibold ${colorClasses}`}>
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  RotateCcw,
  Ban,
  Send,
  BarChart3,
  List,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';

type TabId = 'queue' | 'calendar' | 'stats';
type QueueStatus =
  | 'all'
  | 'queued'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'failed'
  | 'cancelled';

interface QueueItem {
  id: number;
  pinId: number;
  accountId: number;
  scheduledAt: string | null;
  publishMethod: string;
  status: string;
  pinterestPinId: string | null;
  publishedUrl: string | null;
  attemptCount: number;
  lastError: string | null;
  publishedAt: string | null;
  createdAt: string;
  pin?: {
    id: number;
    title: string;
    destinationUrl: string;
  };
}

interface PublishingStats {
  queued: number;
  scheduled: number;
  publishing: number;
  published: number;
  failed: number;
  cancelled: number;
  total: number;
}

interface CalendarItem {
  id: number;
  scheduledAt: string;
  status: string;
  pin?: {
    id: number;
    title: string;
  };
}

const statusConfig: Record<
  string,
  { color: string; icon: typeof CheckCircle2; label: string }
> = {
  queued: { color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: Clock, label: 'Queued' },
  scheduled: { color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: Calendar, label: 'Scheduled' },
  publishing: { color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400', icon: Send, label: 'Publishing' },
  published: { color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle2, label: 'Published' },
  failed: { color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400', icon: XCircle, label: 'Failed' },
  cancelled: { color: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400', icon: Ban, label: 'Cancelled' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] || statusConfig.queued;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${cfg.color}`}
    >
      <Icon className="h-3 w-3" />
      {cfg.label}
    </span>
  );
}

function formatDate(iso: string | null) {
  if (!iso) return '--';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function PublishingCalendarPage() {
  const [tab, setTab] = useState<TabId>('queue');
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [stats, setStats] = useState<PublishingStats | null>(null);
  const [calendarItems, setCalendarItems] = useState<CalendarItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<QueueStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const fetchQueue = useCallback(async () => {
    try {
      const path =
        statusFilter === 'all'
          ? '/publishing/queue'
          : `/publishing/queue?status=${statusFilter}`;
      const data = await api.get<QueueItem[]>(path);
      setQueue(data);
    } catch (err: any) {
      setError(err.message);
    }
  }, [statusFilter]);

  const fetchStats = useCallback(async () => {
    try {
      const data = await api.get<PublishingStats>('/publishing/stats');
      setStats(data);
    } catch (err: any) {
      setError(err.message);
    }
  }, []);

  const fetchCalendar = useCallback(async () => {
    const start = new Date(calendarMonth.year, calendarMonth.month, 1);
    const end = new Date(calendarMonth.year, calendarMonth.month + 1, 0);
    try {
      const data = await api.get<CalendarItem[]>(
        `/publishing/calendar?startDate=${start.toISOString()}&endDate=${end.toISOString()}`,
      );
      setCalendarItems(data);
    } catch (err: any) {
      setError(err.message);
    }
  }, [calendarMonth]);

  useEffect(() => {
    setLoading(true);
    if (tab === 'queue') {
      fetchQueue().finally(() => setLoading(false));
    } else if (tab === 'stats') {
      fetchStats().finally(() => setLoading(false));
    } else {
      fetchCalendar().finally(() => setLoading(false));
    }
  }, [tab, fetchQueue, fetchStats, fetchCalendar]);

  const cancelItem = async (queueItemId: number) => {
    try {
      await api.post(`/publishing/queue/${queueItemId}/cancel`);
      await fetchQueue();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const retryItem = async (queueItemId: number) => {
    try {
      await api.post(`/publishing/queue/${queueItemId}/retry`);
      await fetchQueue();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const prevMonth = () => {
    setCalendarMonth((prev) => {
      const m = prev.month - 1;
      return m < 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: m };
    });
  };

  const nextMonth = () => {
    setCalendarMonth((prev) => {
      const m = prev.month + 1;
      return m > 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: m };
    });
  };

  const monthName = new Date(
    calendarMonth.year,
    calendarMonth.month,
  ).toLocaleString(undefined, { month: 'long', year: 'numeric' });

  const daysInMonth = new Date(
    calendarMonth.year,
    calendarMonth.month + 1,
    0,
  ).getDate();
  const firstDayOfWeek = new Date(
    calendarMonth.year,
    calendarMonth.month,
    1,
  ).getDay();

  const calendarByDay: Record<number, CalendarItem[]> = {};
  calendarItems.forEach((item) => {
    const d = new Date(item.scheduledAt).getDate();
    if (!calendarByDay[d]) calendarByDay[d] = [];
    calendarByDay[d].push(item);
  });

  const tabs: { id: TabId; label: string; icon: typeof List }[] = [
    { id: 'queue', label: 'Queue', icon: List },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'stats', label: 'Stats', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Publishing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Schedule, track, and manage pin publishing to Pinterest
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
          <button
            onClick={() => setError(null)}
            className="ml-auto text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 rounded-lg border border-border bg-muted/50 p-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          {/* Queue Tab */}
          {tab === 'queue' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {(['all', 'queued', 'scheduled', 'publishing', 'published', 'failed', 'cancelled'] as QueueStatus[]).map(
                  (s) => (
                    <button
                      key={s}
                      onClick={() => setStatusFilter(s)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        statusFilter === s
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {s === 'all' ? 'All' : (statusConfig[s]?.label || s)}
                    </button>
                  ),
                )}
              </div>

              {queue.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center rounded-lg border border-dashed border-border">
                  <Send className="mb-2 h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm text-muted-foreground">
                    No items in the publishing queue
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Schedule pins from the Pin Management page
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-lg border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="px-4 py-2 text-left font-medium">Pin</th>
                        <th className="px-4 py-2 text-left font-medium">Status</th>
                        <th className="px-4 py-2 text-left font-medium">Method</th>
                        <th className="px-4 py-2 text-left font-medium">Scheduled</th>
                        <th className="px-4 py-2 text-left font-medium">Published</th>
                        <th className="px-4 py-2 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queue.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-3">
                            <p className="font-medium truncate max-w-[200px]">
                              {item.pin?.title || `Pin #${item.pinId}`}
                            </p>
                            {item.lastError && (
                              <p className="mt-0.5 text-xs text-destructive truncate max-w-[200px]">
                                {item.lastError}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={item.status} />
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.publishMethod}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {formatDate(item.scheduledAt)}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {item.publishedUrl ? (
                              <a
                                href={item.publishedUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-primary hover:underline"
                              >
                                View <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              formatDate(item.publishedAt)
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {(item.status === 'queued' ||
                                item.status === 'scheduled') && (
                                <button
                                  onClick={() => cancelItem(item.id)}
                                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                  title="Cancel"
                                >
                                  <Ban className="h-4 w-4" />
                                </button>
                              )}
                              {item.status === 'failed' && (
                                <button
                                  onClick={() => retryItem(item.id)}
                                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                  title="Retry"
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Calendar Tab */}
          {tab === 'calendar' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  onClick={prevMonth}
                  className="rounded-md p-1.5 hover:bg-muted"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h2 className="text-sm font-semibold">{monthName}</h2>
                <button
                  onClick={nextMonth}
                  className="rounded-md p-1.5 hover:bg-muted"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              <div className="rounded-lg border border-border overflow-hidden">
                <div className="grid grid-cols-7 bg-muted/50">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(
                    (d) => (
                      <div
                        key={d}
                        className="border-b border-border px-2 py-2 text-center text-xs font-medium text-muted-foreground"
                      >
                        {d}
                      </div>
                    ),
                  )}
                </div>
                <div className="grid grid-cols-7">
                  {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="min-h-[80px] border-b border-r border-border bg-muted/20"
                    />
                  ))}
                  {Array.from({ length: daysInMonth }).map((_, i) => {
                    const day = i + 1;
                    const items = calendarByDay[day] || [];
                    const isToday =
                      new Date().getDate() === day &&
                      new Date().getMonth() === calendarMonth.month &&
                      new Date().getFullYear() === calendarMonth.year;
                    return (
                      <div
                        key={day}
                        className={`min-h-[80px] border-b border-r border-border p-1 ${
                          isToday ? 'bg-primary/5' : ''
                        }`}
                      >
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                            isToday
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'text-muted-foreground'
                          }`}
                        >
                          {day}
                        </span>
                        <div className="mt-0.5 space-y-0.5">
                          {items.slice(0, 3).map((item) => (
                            <div
                              key={item.id}
                              className={`truncate rounded px-1 py-0.5 text-[10px] leading-tight ${
                                statusConfig[item.status]?.color ||
                                'bg-muted text-muted-foreground'
                              }`}
                            >
                              {item.pin?.title || `Pin #${item.id}`}
                            </div>
                          ))}
                          {items.length > 3 && (
                            <p className="px-1 text-[10px] text-muted-foreground">
                              +{items.length - 3} more
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Stats Tab */}
          {tab === 'stats' && stats && (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-lg border border-border p-4">
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="mt-1 text-2xl font-semibold">{stats.total}</p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                    <p className="text-xs text-muted-foreground">Published</p>
                  </div>
                  <p className="mt-1 text-2xl font-semibold text-green-600">
                    {stats.published}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-purple-500" />
                    <p className="text-xs text-muted-foreground">Scheduled</p>
                  </div>
                  <p className="mt-1 text-2xl font-semibold text-purple-600">
                    {stats.scheduled}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <p className="text-xs text-muted-foreground">Failed</p>
                  </div>
                  <p className="mt-1 text-2xl font-semibold text-red-600">
                    {stats.failed}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <p className="text-xs text-muted-foreground">Queued</p>
                  </div>
                  <p className="mt-1 text-xl font-semibold">{stats.queued}</p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <Send className="h-4 w-4 text-yellow-500" />
                    <p className="text-xs text-muted-foreground">Publishing</p>
                  </div>
                  <p className="mt-1 text-xl font-semibold">
                    {stats.publishing}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-4">
                  <div className="flex items-center gap-1.5">
                    <Ban className="h-4 w-4 text-gray-500" />
                    <p className="text-xs text-muted-foreground">Cancelled</p>
                  </div>
                  <p className="mt-1 text-xl font-semibold">
                    {stats.cancelled}
                  </p>
                </div>
              </div>

              {stats.total > 0 && (
                <div className="rounded-lg border border-border p-4">
                  <h3 className="mb-3 text-sm font-medium">Success Rate</h3>
                  <div className="h-4 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-green-500 transition-all"
                      style={{
                        width: `${
                          stats.total > 0
                            ? ((stats.published / stats.total) * 100).toFixed(1)
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {stats.total > 0
                      ? ((stats.published / stats.total) * 100).toFixed(1)
                      : 0}
                    % of pins published successfully
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === 'stats' && !stats && (
            <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
              <p className="text-sm text-muted-foreground">
                No publishing data available yet
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

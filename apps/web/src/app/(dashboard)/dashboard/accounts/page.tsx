'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  Link2,
  Link2Off,
  RefreshCw,
  ExternalLink,
  Target,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Settings,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';

interface PinterestAccount {
  id: number;
  pinterestUserId: string;
  username: string;
  displayName: string;
  profileImage: string | null;
  isActive: boolean;
  createdAt: string;
}

interface PinterestBoard {
  id: number;
  name: string;
  description: string | null;
  pinterestBoardId: string | null;
  boardType: string;
  pinCount: number;
  isPublishingTarget: boolean;
  lastSyncedAt: string | null;
}

interface ScheduleConfig {
  id: number;
  timezone: string;
  maxPinsPerDay: number;
  minIntervalMinutes: number;
  preferredHours: number[];
  activeDays: number[];
  isActive: boolean;
}

export default function PinterestAccountsPage() {
  const [accounts, setAccounts] = useState<PinterestAccount[]>([]);
  const [boards, setBoards] = useState<PinterestBoard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState<number | null>(null);
  const [expandedAccount, setExpandedAccount] = useState<number | null>(null);
  const [scheduleConfig, setScheduleConfig] = useState<ScheduleConfig | null>(null);
  const [editingSchedule, setEditingSchedule] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    timezone: 'America/New_York',
    maxPinsPerDay: 25,
    minIntervalMinutes: 30,
    isActive: true,
  });

  const fetchAccounts = useCallback(async () => {
    try {
      const data = await api.get<PinterestAccount[]>('/publishing/accounts');
      setAccounts(data);
      if (data.length > 0 && !expandedAccount) {
        setExpandedAccount(data[0].id);
      }
    } catch (err: any) {
      setError(err.message);
    }
  }, [expandedAccount]);

  const fetchBoards = useCallback(async (accountId?: number) => {
    try {
      const path = accountId
        ? `/publishing/boards?accountId=${accountId}`
        : '/publishing/boards';
      const data = await api.get<PinterestBoard[]>(path);
      setBoards(data);
    } catch {
      setBoards([]);
    }
  }, []);

  const fetchSchedule = useCallback(async (accountId: number) => {
    try {
      const data = await api.get<ScheduleConfig>(
        `/publishing/accounts/${accountId}/schedule`,
      );
      setScheduleConfig(data);
      setScheduleForm({
        timezone: data.timezone,
        maxPinsPerDay: data.maxPinsPerDay,
        minIntervalMinutes: data.minIntervalMinutes,
        isActive: data.isActive,
      });
    } catch {
      setScheduleConfig(null);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchAccounts(), fetchBoards()]).finally(() =>
      setLoading(false),
    );
  }, [fetchAccounts, fetchBoards]);

  useEffect(() => {
    if (expandedAccount) {
      fetchBoards(expandedAccount);
      fetchSchedule(expandedAccount);
    }
  }, [expandedAccount, fetchBoards, fetchSchedule]);

  const connectPinterest = async () => {
    try {
      const data = await api.get<{ url: string }>(
        '/publishing/pinterest/oauth-url?redirectUri=' +
          encodeURIComponent(window.location.origin + '/dashboard/accounts/callback'),
      );
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const disconnectAccount = async (accountId: number) => {
    try {
      await api.post(`/publishing/accounts/${accountId}/disconnect`);
      await fetchAccounts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const reconnectAccount = async (accountId: number) => {
    try {
      await api.post(`/publishing/accounts/${accountId}/reconnect`);
      await fetchAccounts();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const syncBoards = async (accountId: number) => {
    setSyncing(accountId);
    try {
      await api.post(`/publishing/accounts/${accountId}/sync-boards`);
      await fetchBoards(accountId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSyncing(null);
    }
  };

  const toggleTarget = async (boardId: number) => {
    try {
      await api.patch(`/publishing/boards/${boardId}/toggle-target`);
      if (expandedAccount) {
        await fetchBoards(expandedAccount);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const saveSchedule = async (accountId: number) => {
    try {
      await api.put(`/publishing/accounts/${accountId}/schedule`, scheduleForm);
      await fetchSchedule(accountId);
      setEditingSchedule(false);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pinterest Accounts</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Connect and manage Pinterest accounts for publishing
          </p>
        </div>
        <button
          onClick={connectPinterest}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          <Link2 className="h-4 w-4" />
          Connect Pinterest
        </button>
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

      {accounts.length === 0 ? (
        <div className="flex h-64 flex-col items-center justify-center rounded-lg border border-dashed border-border">
          <Link2Off className="mb-3 h-10 w-10 text-muted-foreground/50" />
          <p className="text-sm font-medium">No accounts connected</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Connect a Pinterest account to start publishing pins
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            Pinterest API credentials required in .env
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {accounts.map((account) => (
            <div
              key={account.id}
              className="rounded-lg border border-border bg-card"
            >
              <div
                className="flex cursor-pointer items-center justify-between p-4"
                onClick={() =>
                  setExpandedAccount(
                    expandedAccount === account.id ? null : account.id,
                  )
                }
              >
                <div className="flex items-center gap-3">
                  {expandedAccount === account.id ? (
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  )}
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-muted text-sm font-semibold">
                    {account.displayName?.[0] || account.username?.[0] || 'P'}
                  </div>
                  <div>
                    <p className="text-sm font-medium">
                      {account.displayName || account.username}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      @{account.username}
                    </p>
                  </div>
                  <span
                    className={`ml-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                      account.isActive
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    }`}
                  >
                    {account.isActive ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <AlertCircle className="h-3 w-3" />
                    )}
                    {account.isActive ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      syncBoards(account.id);
                    }}
                    disabled={syncing === account.id}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${syncing === account.id ? 'animate-spin' : ''}`}
                    />
                    Sync Boards
                  </button>
                  {account.isActive ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        disconnectAccount(account.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-destructive/50 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                    >
                      <Link2Off className="h-3 w-3" />
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        reconnectAccount(account.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted"
                    >
                      <Link2 className="h-3 w-3" />
                      Reconnect
                    </button>
                  )}
                </div>
              </div>

              {expandedAccount === account.id && (
                <div className="border-t border-border p-4 space-y-4">
                  {/* Boards */}
                  <div>
                    <h3 className="mb-2 text-sm font-medium">
                      Boards ({boards.length})
                    </h3>
                    {boards.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No boards synced. Click &quot;Sync Boards&quot; to fetch
                        boards from Pinterest.
                      </p>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {boards.map((board) => (
                          <div
                            key={board.id}
                            className={`flex items-center justify-between rounded-md border p-3 ${
                              board.isPublishingTarget
                                ? 'border-primary/50 bg-primary/5'
                                : 'border-border'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {board.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {board.pinCount} pins
                                {board.boardType !== 'default' &&
                                  ` - ${board.boardType}`}
                              </p>
                            </div>
                            <button
                              onClick={() => toggleTarget(board.id)}
                              className={`ml-2 shrink-0 rounded-md p-1.5 ${
                                board.isPublishingTarget
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-muted text-muted-foreground hover:text-foreground'
                              }`}
                              title={
                                board.isPublishingTarget
                                  ? 'Remove as publishing target'
                                  : 'Set as publishing target'
                              }
                            >
                              <Target className="h-4 w-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Schedule Config */}
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-sm font-medium flex items-center gap-1.5">
                        <Settings className="h-4 w-4" />
                        Publishing Schedule
                      </h3>
                      {!editingSchedule && (
                        <button
                          onClick={() => setEditingSchedule(true)}
                          className="text-xs text-primary hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {editingSchedule ? (
                      <div className="space-y-3 rounded-md border border-border p-3">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block">
                            <span className="text-xs font-medium">
                              Timezone
                            </span>
                            <input
                              type="text"
                              value={scheduleForm.timezone}
                              onChange={(e) =>
                                setScheduleForm({
                                  ...scheduleForm,
                                  timezone: e.target.value,
                                })
                              }
                              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                            />
                          </label>
                          <label className="block">
                            <span className="text-xs font-medium">
                              Max Pins/Day
                            </span>
                            <input
                              type="number"
                              value={scheduleForm.maxPinsPerDay}
                              onChange={(e) =>
                                setScheduleForm({
                                  ...scheduleForm,
                                  maxPinsPerDay: Number(e.target.value),
                                })
                              }
                              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                            />
                          </label>
                          <label className="block">
                            <span className="text-xs font-medium">
                              Min Interval (minutes)
                            </span>
                            <input
                              type="number"
                              value={scheduleForm.minIntervalMinutes}
                              onChange={(e) =>
                                setScheduleForm({
                                  ...scheduleForm,
                                  minIntervalMinutes: Number(e.target.value),
                                })
                              }
                              className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-1.5 text-sm"
                            />
                          </label>
                          <label className="flex items-center gap-2 self-end">
                            <input
                              type="checkbox"
                              checked={scheduleForm.isActive}
                              onChange={(e) =>
                                setScheduleForm({
                                  ...scheduleForm,
                                  isActive: e.target.checked,
                                })
                              }
                              className="rounded border-border"
                            />
                            <span className="text-xs font-medium">Active</span>
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => saveSchedule(account.id)}
                            className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingSchedule(false)}
                            className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-muted"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : scheduleConfig ? (
                      <div className="grid gap-2 text-xs sm:grid-cols-4">
                        <div className="rounded-md border border-border p-2">
                          <p className="text-muted-foreground">Timezone</p>
                          <p className="font-medium">
                            {scheduleConfig.timezone}
                          </p>
                        </div>
                        <div className="rounded-md border border-border p-2">
                          <p className="text-muted-foreground">Max Pins/Day</p>
                          <p className="font-medium">
                            {scheduleConfig.maxPinsPerDay}
                          </p>
                        </div>
                        <div className="rounded-md border border-border p-2">
                          <p className="text-muted-foreground">Min Interval</p>
                          <p className="font-medium">
                            {scheduleConfig.minIntervalMinutes}m
                          </p>
                        </div>
                        <div className="rounded-md border border-border p-2">
                          <p className="text-muted-foreground">Status</p>
                          <p className="font-medium">
                            {scheduleConfig.isActive ? 'Active' : 'Paused'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        No schedule configured yet.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

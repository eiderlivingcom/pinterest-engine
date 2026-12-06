'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import {
  LayoutGrid,
  Loader2,
  AlertCircle,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  ExternalLink,
  Image,
} from 'lucide-react';

interface Board {
  id: number;
  pinterestBoardId: string;
  name: string;
  description: string | null;
  url: string | null;
  pinCount: number;
  followerCount: number;
  isTarget: boolean;
  lastSyncedAt: string | null;
}

interface PinBoard {
  id: number;
  name: string;
  pinsCount: number;
}

export default function PinterestBoardsPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [pinBoards, setPinBoards] = useState<PinBoard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState<number | null>(null);
  const [tab, setTab] = useState<'synced' | 'assigned'>('synced');

  const loadData = useCallback(async () => {
    try {
      const [b, pb] = await Promise.all([
        api.get<Board[]>('/publishing/boards').catch(() => [] as Board[]),
        api.get<PinBoard[]>('/pins/boards').catch(() => [] as PinBoard[]),
      ]);
      setBoards(b);
      setPinBoards(pb);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const toggleTarget = async (boardId: number) => {
    setToggling(boardId);
    try {
      const updated = await api.patch<Board>(`/publishing/boards/${boardId}/toggle-target`, {});
      setBoards((prev) => prev.map((b) => (b.id === boardId ? { ...b, isTarget: updated.isTarget } : b)));
    } catch (e: any) {
      setError(e.message);
    } finally {
      setToggling(null);
    }
  };

  const targetCount = boards.filter((b) => b.isTarget).length;
  const totalPins = boards.reduce((s, b) => s + (b.pinCount || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Pinterest Boards</h1>
          <p className="mt-1 text-sm text-muted-foreground">Board discovery, sync, and target management</p>
        </div>
        <button onClick={() => { setLoading(true); loadData(); }} className="inline-flex items-center gap-2 rounded-md border border-input px-3 py-2 text-sm hover:bg-muted">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" />{error}
          <button onClick={() => setError('')} className="ml-auto text-xs underline">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { l: 'Synced Boards', v: boards.length, i: LayoutGrid },
          { l: 'Target Boards', v: targetCount, i: ToggleRight },
          { l: 'Total Pins', v: totalPins, i: Image },
          { l: 'Assigned Boards', v: pinBoards.length, i: ExternalLink },
        ].map((s) => (
          <div key={s.l} className="rounded-lg border border-border p-3">
            <div className="flex items-center gap-2"><s.i className="h-4 w-4 text-muted-foreground" /><p className="text-xs text-muted-foreground">{s.l}</p></div>
            <p className="mt-1 text-2xl font-semibold">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 border-b border-border">
        {(['synced', 'assigned'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'border-b-2 border-primary text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            {t === 'synced' ? `Synced Boards (${boards.length})` : `Pin Assignments (${pinBoards.length})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex h-32 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : tab === 'synced' ? (
        boards.length > 0 ? (
          <div className="space-y-2">
            {boards.map((board) => (
              <div key={board.id} className="flex items-center justify-between rounded-lg border border-border p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{board.name}</span>
                    {board.url && (
                      <a href={board.url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground">
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  {board.description && <p className="mt-0.5 truncate text-xs text-muted-foreground">{board.description}</p>}
                  <div className="mt-1 flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{board.pinCount} pins</span>
                    <span>{board.followerCount} followers</span>
                    {board.lastSyncedAt && <span>Synced {new Date(board.lastSyncedAt).toLocaleDateString()}</span>}
                  </div>
                </div>
                <button onClick={() => toggleTarget(board.id)} disabled={toggling === board.id} className="ml-4 flex items-center gap-2 rounded-md border border-input px-3 py-1.5 text-xs hover:bg-muted disabled:opacity-50">
                  {toggling === board.id ? <Loader2 className="h-4 w-4 animate-spin" /> : board.isTarget ? <ToggleRight className="h-4 w-4 text-green-500" /> : <ToggleLeft className="h-4 w-4 text-muted-foreground" />}
                  {board.isTarget ? 'Target' : 'Not Target'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed border-border">
            <div className="text-center">
              <LayoutGrid className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">No boards synced yet. Connect a Pinterest account first.</p>
            </div>
          </div>
        )
      ) : pinBoards.length > 0 ? (
        <div className="rounded-lg border border-border p-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="pb-2 pr-3">Board</th>
                <th className="pb-2 text-right">Pins Assigned</th>
              </tr>
            </thead>
            <tbody>
              {pinBoards.map((pb) => (
                <tr key={pb.id} className="border-b border-border/50">
                  <td className="py-2 pr-3 font-medium">{pb.name}</td>
                  <td className="py-2 text-right">{pb.pinsCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No pin-board assignments yet.</p>
        </div>
      )}
    </div>
  );
}

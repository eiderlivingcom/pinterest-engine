'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Plus,
  Search,
  Copy,
  Trash2,
  Edit3,
  Image,
  Tag,
  Layers,
  ChevronRight,
  X,
  Save,
  Eye,
  EyeOff,
} from 'lucide-react';

interface PromptTemplate {
  id: number;
  name: string;
  promptText: string;
  category: string | null;
  aiProvider: string;
  model: string;
  aspectRatio: string;
  quality: string | null;
  negativePrompt: string | null;
  isActive: boolean;
  version: number;
  referenceCount: number;
  campaignCount: number;
  createdAt: string;
  updatedAt: string;
}

interface PromptDetail extends PromptTemplate {
  references: ReferenceImage[];
  campaigns: { id: number; name: string; status: string }[];
}

interface ReferenceImage {
  id: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  width: number | null;
  height: number | null;
  sortOrder: number;
  createdAt: string;
}

interface CategoryCount {
  category: string;
  count: number;
}

type ViewMode = 'list' | 'detail' | 'create' | 'edit';

const PROVIDER_MODELS: Record<string, string[]> = {
  gemini: ['gemini-2.0-flash', 'gemini-2.0-flash-lite', 'imagen-3.0-generate-002'],
  openai: ['gpt-image-1', 'dall-e-3'],
};

const ASPECT_RATIOS = ['1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9'];

const EMPTY_FORM = {
  name: '',
  promptText: '',
  category: '',
  aiProvider: 'gemini',
  model: 'gemini-2.0-flash',
  aspectRatio: '2:3',
  quality: '',
  negativePrompt: '',
  isActive: true,
};

export default function PromptStudioPage() {
  const queryClient = useQueryClient();
  const [view, setView] = useState<ViewMode>('list');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: prompts = [], isLoading } = useQuery<PromptTemplate[]>({
    queryKey: ['prompts', categoryFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      if (categoryFilter) params.set('category', categoryFilter);
      const qs = params.toString();
      return api.get(`/prompts${qs ? `?${qs}` : ''}`);
    },
  });

  const { data: categories = [] } = useQuery<CategoryCount[]>({
    queryKey: ['prompt-categories'],
    queryFn: () => api.get('/prompts/categories'),
  });

  const { data: detail } = useQuery<PromptDetail>({
    queryKey: ['prompt-detail', selectedId],
    queryFn: () => api.get(`/prompts/${selectedId}`),
    enabled: !!selectedId && (view === 'detail' || view === 'edit'),
  });

  const createMutation = useMutation({
    mutationFn: (data: typeof EMPTY_FORM) => api.post('/prompts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
      queryClient.invalidateQueries({ queryKey: ['prompt-categories'] });
      setView('list');
      setForm({ ...EMPTY_FORM });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<typeof EMPTY_FORM> }) =>
      api.put(`/prompts/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
      queryClient.invalidateQueries({ queryKey: ['prompt-detail', editingId] });
      queryClient.invalidateQueries({ queryKey: ['prompt-categories'] });
      setView('detail');
      setEditingId(null);
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: (id: number) => api.post(`/prompts/${id}/duplicate`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/prompts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prompts'] });
      queryClient.invalidateQueries({ queryKey: ['prompt-categories'] });
      setView('list');
      setSelectedId(null);
    },
  });

  const filteredPrompts = prompts.filter((p) =>
    searchQuery
      ? p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.promptText.toLowerCase().includes(searchQuery.toLowerCase())
      : true,
  );

  function openCreate() {
    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    setView('create');
  }

  function openEdit(prompt: PromptDetail) {
    setForm({
      name: prompt.name,
      promptText: prompt.promptText,
      category: prompt.category || '',
      aiProvider: prompt.aiProvider,
      model: prompt.model,
      aspectRatio: prompt.aspectRatio,
      quality: prompt.quality || '',
      negativePrompt: prompt.negativePrompt || '',
      isActive: prompt.isActive,
    });
    setEditingId(prompt.id);
    setView('edit');
  }

  function openDetail(id: number) {
    setSelectedId(id);
    setView('detail');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...form,
      category: form.category || undefined,
      quality: form.quality || undefined,
      negativePrompt: form.negativePrompt || undefined,
    };
    if (view === 'edit' && editingId) {
      updateMutation.mutate({ id: editingId, data: payload });
    } else {
      createMutation.mutate(payload as any);
    }
  }

  // ── List View ──
  if (view === 'list') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">Prompt Studio</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage reusable image prompt templates
            </p>
          </div>
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            New Prompt
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search prompts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.category} value={c.category}>
                {c.category} ({c.count})
              </option>
            ))}
          </select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total', value: prompts.length, icon: Layers },
            { label: 'Active', value: prompts.filter((p) => p.isActive).length, icon: Eye },
            { label: 'Categories', value: categories.length, icon: Tag },
            { label: 'With refs', value: prompts.filter((p) => p.referenceCount > 0).length, icon: Image },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Icon className="h-4 w-4" />
                <span className="text-xs">{label}</span>
              </div>
              <p className="mt-1 text-lg font-semibold">{value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        {isLoading ? (
          <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            Loading prompts...
          </div>
        ) : filteredPrompts.length === 0 ? (
          <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border">
            <Layers className="h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm text-muted-foreground">
              {searchQuery || categoryFilter ? 'No prompts match your filters' : 'No prompt templates yet'}
            </p>
            {!searchQuery && !categoryFilter && (
              <button onClick={openCreate} className="text-sm text-primary hover:underline">
                Create your first prompt
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/50">
                <tr>
                  <th className="px-4 py-2.5 text-left font-medium">Name</th>
                  <th className="px-4 py-2.5 text-left font-medium">Provider</th>
                  <th className="px-4 py-2.5 text-left font-medium">Ratio</th>
                  <th className="px-4 py-2.5 text-left font-medium">Category</th>
                  <th className="px-4 py-2.5 text-center font-medium">Refs</th>
                  <th className="px-4 py-2.5 text-center font-medium">Campaigns</th>
                  <th className="px-4 py-2.5 text-center font-medium">Ver</th>
                  <th className="px-4 py-2.5 text-center font-medium">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredPrompts.map((p) => (
                  <tr key={p.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => openDetail(p.id)}>
                    <td className="px-4 py-2.5 font-medium">{p.name}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs">
                        {p.aiProvider}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{p.aspectRatio}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{p.category || '-'}</td>
                    <td className="px-4 py-2.5 text-center">{p.referenceCount}</td>
                    <td className="px-4 py-2.5 text-center">{p.campaignCount}</td>
                    <td className="px-4 py-2.5 text-center text-muted-foreground">v{p.version}</td>
                    <td className="px-4 py-2.5 text-center">
                      {p.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2 py-0.5 text-xs text-green-600">
                          <Eye className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                          <EyeOff className="h-3 w-3" /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => duplicateMutation.mutate(p.id)}
                          className="rounded p-1 hover:bg-muted" title="Duplicate"
                        >
                          <Copy className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this prompt template?')) deleteMutation.mutate(p.id);
                          }}
                          className="rounded p-1 hover:bg-muted" title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // ── Detail View ──
  if (view === 'detail' && detail) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <button onClick={() => setView('list')} className="hover:text-foreground">
            Prompt Studio
          </button>
          <ChevronRight className="h-4 w-4" />
          <span className="text-foreground">{detail.name}</span>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">{detail.name}</h1>
            <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
              <span>{detail.aiProvider} / {detail.model}</span>
              <span>v{detail.version}</span>
              <span>{detail.aspectRatio}</span>
              {detail.category && (
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs">
                  <Tag className="mr-1 h-3 w-3" />
                  {detail.category}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => openEdit(detail)}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              <Edit3 className="h-4 w-4" /> Edit
            </button>
            <button
              onClick={() => duplicateMutation.mutate(detail.id)}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
            >
              <Copy className="h-4 w-4" /> Duplicate
            </button>
            <button
              onClick={() => {
                if (confirm('Delete this prompt template?')) deleteMutation.mutate(detail.id);
              }}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>

        {/* Prompt Text */}
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-2 text-sm font-medium">Prompt Text</h3>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
            {detail.promptText}
          </pre>
        </div>

        {detail.negativePrompt && (
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="mb-2 text-sm font-medium">Negative Prompt</h3>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
              {detail.negativePrompt}
            </pre>
          </div>
        )}

        {/* Settings Grid */}
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Provider', value: detail.aiProvider },
            { label: 'Model', value: detail.model },
            { label: 'Aspect Ratio', value: detail.aspectRatio },
            { label: 'Quality', value: detail.quality || 'Default' },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-lg border border-border bg-card p-3">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-medium">{value}</p>
            </div>
          ))}
        </div>

        {/* Reference Images */}
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">
              Reference Images ({detail.references.length})
            </h3>
          </div>
          {detail.references.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              No reference images attached. Reference images will be uploadable once Google Drive integration is complete.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {detail.references.map((ref) => (
                <div key={ref.id} className="rounded-lg border border-border p-2 text-xs">
                  <div className="flex h-20 items-center justify-center rounded bg-muted">
                    <Image className="h-6 w-6 text-muted-foreground/50" />
                  </div>
                  <p className="mt-1 truncate font-medium">{ref.fileName}</p>
                  <p className="text-muted-foreground">
                    {ref.width && ref.height ? `${ref.width}x${ref.height}` : ref.mimeType}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assigned Campaigns */}
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="text-sm font-medium">
            Assigned Campaigns ({detail.campaigns.length})
          </h3>
          {detail.campaigns.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Not assigned to any campaigns yet.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {detail.campaigns.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-lg border border-border p-2">
                  <span className="text-sm font-medium">{c.name}</span>
                  <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-xs">
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Create / Edit Form ──
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <button onClick={() => setView(editingId ? 'detail' : 'list')} className="hover:text-foreground">
          {editingId ? 'Back' : 'Prompt Studio'}
        </button>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">{editingId ? 'Edit Prompt' : 'New Prompt'}</span>
      </div>

      <h1 className="text-xl font-semibold">
        {editingId ? 'Edit Prompt Template' : 'Create Prompt Template'}
      </h1>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            placeholder="e.g., Pinterest Pin - Product Lifestyle"
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Prompt Text */}
        <div>
          <label className="block text-sm font-medium mb-1">Prompt Text</label>
          <textarea
            value={form.promptText}
            onChange={(e) => setForm({ ...form, promptText: e.target.value })}
            required
            rows={6}
            placeholder="Create a Pinterest-optimized image of {{keyword}} with..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Use {'{{keyword}}'} as a placeholder for campaign keywords.
          </p>
        </div>

        {/* Provider + Model row */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">AI Provider</label>
            <select
              value={form.aiProvider}
              onChange={(e) => {
                const provider = e.target.value;
                setForm({
                  ...form,
                  aiProvider: provider,
                  model: PROVIDER_MODELS[provider][0],
                });
              }}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="gemini">Gemini</option>
              <option value="openai">OpenAI</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Model</label>
            <select
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {PROVIDER_MODELS[form.aiProvider]?.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Aspect Ratio + Quality + Category */}
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Aspect Ratio</label>
            <select
              value={form.aspectRatio}
              onChange={(e) => setForm({ ...form, aspectRatio: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ASPECT_RATIOS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Quality</label>
            <input
              type="text"
              value={form.quality}
              onChange={(e) => setForm({ ...form, quality: e.target.value })}
              placeholder="e.g., hd, standard"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <input
              type="text"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="e.g., lifestyle, product"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
        </div>

        {/* Negative Prompt */}
        <div>
          <label className="block text-sm font-medium mb-1">Negative Prompt (optional)</label>
          <textarea
            value={form.negativePrompt}
            onChange={(e) => setForm({ ...form, negativePrompt: e.target.value })}
            rows={3}
            placeholder="blurry, distorted, low quality, watermark..."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Active toggle */}
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="isActive"
            checked={form.isActive}
            onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            className="rounded border-border"
          />
          <label htmlFor="isActive" className="text-sm">Active (available for generation)</label>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={createMutation.isPending || updateMutation.isPending}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {editingId ? 'Save Changes' : 'Create Prompt'}
          </button>
          <button
            type="button"
            onClick={() => setView(editingId ? 'detail' : 'list')}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
          >
            <X className="h-4 w-4" /> Cancel
          </button>
          {(createMutation.isError || updateMutation.isError) && (
            <p className="text-sm text-red-500">
              {(createMutation.error || updateMutation.error)?.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}

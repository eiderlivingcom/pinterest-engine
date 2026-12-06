export interface CollectedItem {
  type: 'keyword' | 'pin' | 'board';
  data: Record<string, any>;
  pinterestUrl?: string;
  collectedAt: string;
}

export interface PublishQueueItem {
  id: number;
  pinId: number;
  title: string;
  description: string;
  destinationUrl: string;
  imageUrl: string | null;
  boardName: string | null;
  status: string;
  scheduledAt: string | null;
}

export interface ExtensionState {
  isAuthenticated: boolean;
  activeCampaignId: number | null;
  activeCampaignName: string | null;
  deviceId: string | null;
  collectedCount: number;
  isPublishing: boolean;
  publishingProgress: { current: number; total: number } | null;
}

const DEFAULT_STATE: ExtensionState = {
  isAuthenticated: false,
  activeCampaignId: null,
  activeCampaignName: null,
  deviceId: null,
  collectedCount: 0,
  isPublishing: false,
  publishingProgress: null,
};

export async function getState(): Promise<ExtensionState> {
  const result = await chrome.storage.local.get('pe_state');
  return { ...DEFAULT_STATE, ...result.pe_state };
}

export async function setState(partial: Partial<ExtensionState>): Promise<ExtensionState> {
  const current = await getState();
  const updated = { ...current, ...partial };
  await chrome.storage.local.set({ pe_state: updated });
  return updated;
}

export async function getCollectedItems(): Promise<CollectedItem[]> {
  const result = await chrome.storage.local.get('pe_collected');
  return result.pe_collected || [];
}

export async function addCollectedItem(item: CollectedItem): Promise<number> {
  const items = await getCollectedItems();
  items.push(item);
  await chrome.storage.local.set({ pe_collected: items });
  await setState({ collectedCount: items.length });
  return items.length;
}

export async function clearCollectedItems(): Promise<void> {
  await chrome.storage.local.set({ pe_collected: [] });
  await setState({ collectedCount: 0 });
}

export function generateDeviceId(): string {
  return crypto.randomUUID();
}

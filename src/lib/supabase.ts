import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';

export type BackendMode = 'supabase' | 'local-demo';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/**
 * Checks whether valid non-placeholder Supabase credentials are configured.
 * Never expects or reads a service_role key in client-side code.
 */
export function isSupabaseConfigured(): boolean {
  if (!supabaseUrl || !supabaseAnonKey) return false;
  if (supabaseUrl.includes('your-project') || supabaseAnonKey.includes('your-anon-key')) {
    return false;
  }
  try {
    const parsed = new URL(supabaseUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getBackendMode(): BackendMode {
  return isSupabaseConfigured() ? 'supabase' : 'local-demo';
}

let cachedClient: SupabaseClient | null = null;

/**
 * Returns a lazily initialised Supabase browser client using the public anon key,
 * or null when running in local-demo fallback mode.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return cachedClient;
}

export interface RealtimeTableHandler {
  table: string;
  event?: '*' | 'INSERT' | 'UPDATE' | 'DELETE';
  filter?: string;
  onChange: () => void;
}

/**
 * Subscribes to Postgres changes on core SnackStop tables when Supabase is active.
 * Returns a cleanup callback that safely removes the channel on unmount.
 */
export function subscribeToSnackStopRealtime(
  channelName: string,
  handlers: RealtimeTableHandler[],
): () => void {
  const client = getSupabaseClient();
  if (!client || handlers.length === 0) {
    return () => {};
  }

  let channel: RealtimeChannel = client.channel(channelName);
  for (const h of handlers) {
    channel = channel.on(
      'postgres_changes',
      {
        event: h.event ?? '*',
        schema: 'public',
        table: h.table,
        ...(h.filter ? { filter: h.filter } : {}),
      },
      () => {
        h.onChange();
      },
    );
  }

  channel.subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://pipudmsgubulvbhtzmdc.supabase.co';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_3fMyT0id96daJmjWxKzPAg_5eTX-l3m';

function headers(extra = {}) {
  return {
    apikey: SUPABASE_KEY,
    'Content-Type': 'application/json',
    ...extra,
  };
}

export const sharingService = {
  async publishSharedNote(note, permission = 'view') {
    const shareId =
      note.shareId ||
      `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

    const payload = {
      share_id: shareId,
      title: note.title || 'Untitled Note',
      content: note.content || '',
      floating_objects: note.floatingObjects || [],
      permission,
      is_public: true,
      updated_at: new Date().toISOString(),
    };

    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/shared_notes?on_conflict=share_id`,
      {
      method: 'POST',
      headers: headers({
        Prefer: 'resolution=merge-duplicates,return=representation',
      }),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Failed to publish note (${res.status})`);
    }

    const url = `${window.location.origin}/?share=${shareId}`;
    return { shareId, url, permission };
  },

  async fetchSharedNote(shareId) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/shared_notes?share_id=eq.${encodeURIComponent(shareId)}&select=*`,
      { headers: headers() },
    );
    if (!res.ok) {
      throw new Error(`Failed to load shared note (${res.status})`);
    }
    const rows = await res.json();
    return rows[0] || null;
  },

  async updateSharedNote(shareId, patch) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/shared_notes?share_id=eq.${encodeURIComponent(shareId)}`,
      {
        method: 'PATCH',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify({
          ...patch,
          updated_at: new Date().toISOString(),
        }),
      },
    );
    if (!res.ok) {
      throw new Error(`Failed to update shared note (${res.status})`);
    }
    const rows = await res.json();
    return rows[0] || null;
  },
};

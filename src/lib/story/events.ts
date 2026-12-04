'use client';

export type DemoStoryEventName =
  | 'story_started'
  | 'scene_viewed'
  | 'story_completed'
  | 'calculator_used'
  | 'cta_test_lead'
  | 'cta_whatsapp'
  | 'story_closed_early';

const SESSION_KEY = 'leaddesk_story_session_id';

export function getStorySessionId(): string {
  if (typeof window === 'undefined') {
    return 'ssr-session';
  }
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const nextId =
      typeof window.crypto?.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `story-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    window.sessionStorage.setItem(SESSION_KEY, nextId);
    return nextId;
  } catch {
    return `story-${Date.now()}`;
  }
}

export function trackStoryEvent(input: {
  event: DemoStoryEventName;
  sceneId?: string | null;
  meta?: Record<string, unknown>;
}) {
  if (typeof window === 'undefined') return;
  const payload = {
    session_id: getStorySessionId(),
    event: input.event,
    scene_id: input.sceneId ?? null,
    meta: input.meta ?? {},
  };

  void fetch('/api/demo-events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => undefined);
}

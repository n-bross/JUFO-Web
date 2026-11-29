import { useCallback, useEffect, useState } from 'react';
import { events, withAvailability, type EventAvailability, type JufoEvent } from '@/data/events';
import { API_ENDPOINTS, requestJson } from '@/lib/api';

/**
 * Events merged with live availability from the registration API. Falls back to the static
 * counts when the API is unreachable (e.g. local Vite dev without functions).
 */
export function useEvents() {
  const [availability, setAvailability] = useState<Record<string, EventAvailability>>({});

  const refresh = useCallback(async () => {
    try {
      const result = await requestJson(API_ENDPOINTS.eventRegistrations);
      const live = result.ok ? result.data?.availability : undefined;
      if (live && typeof live === 'object') setAvailability(live as Record<string, EventAvailability>);
    } catch {
      // Keep the last known (or static) availability.
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const merged: JufoEvent[] = events.map((event) => withAvailability(event, availability[event.id]));
  return { events: merged, refresh };
}

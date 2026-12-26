import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { useEffect, useState, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { previewManager } from '@/features/preview/PreviewPlaybackManager';
import { usePreferences, useSession } from '@/features/session/useSession';
import { flushOutbox } from '@/features/watch-history/progress';
import { useMedia, useReducedMotion } from '@/hooks/useMedia';
import { isRetryable, ServicesContext, type Services } from '@/services';
import { media } from '@/styles/breakpoints';

export const createQueryClient = () => new QueryClient({
  defaultOptions: { queries: { staleTime: 5 * 60_000, gcTime: 30 * 60_000, refetchOnWindowFocus: false, retry: (n, e) => n < 2 && isRetryable(e), retryDelay: (n) => 400 * 2 ** n } },
});

export function Providers({ services, children, client }: { services: Services; children: ReactNode; client?: QueryClient }) {
  const [queryClient] = useState(() => client ?? createQueryClient());
  return (
    <ServicesContext value={services}>
      <QueryClientProvider client={queryClient}>
        <MotionConfig reducedMotion="user">
          <AppEffects services={services} />
          <ErrorBoundary title="Something went wrong">{children}</ErrorBoundary>
        </MotionConfig>
      </QueryClientProvider>
    </ServicesContext>
  );
}

/** Cross-cutting wiring: tenant branding, preview policy, and unsent progress. */
function AppEffects({ services }: { services: Services }) {
  const { data: session } = useSession();
  const prefs = usePreferences();
  const reduced = useReducedMotion();
  const canHover = useMedia(media.hover);
  useEffect(() => {
    if (!session) return;
    document.documentElement.style.setProperty('--accent-primary', session.tenant.accentColor);
    document.title = session.tenant.productName;
  }, [session]);
  useEffect(() => {
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false;
    // Keyboards exist on touch devices too, so only the feature flag turns expansion off; touch never sends hover.
    previewManager.enabled = session?.features.hoverPreviews !== false;
    previewManager.autoplay = canHover && prefs.autoplayPreviews && !prefs.dataSaver && !saveData && !reduced;
  }, [session, prefs, reduced, canHover]);
  useEffect(() => previewManager.connect(), []);
  useEffect(() => {
    const flush = () => void flushOutbox(services.history);
    flush();
    addEventListener('online', flush);
    return () => removeEventListener('online', flush);
  }, [services]);
  return null;
}

import { Notice } from '@/components/common/Notice';
/** Also catches lazy chunks that fail to download after a new release. */
export function RouteError() { return <Notice title="This page could not be loaded" onRetry={() => location.reload()}>Check your connection, then try again.</Notice>; }

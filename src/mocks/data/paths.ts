export interface PathSeed { id: string; title: string; description: string; ids: string[]; dueInDays?: number }
export const paths: PathSeed[] = [
  { id: 'annual-compliance', title: 'Annual Compliance 2026', description: 'The required set. Finish it in one sitting or spread it across the month.', dueInDays: 21,
    ids: ['information-security-essentials', 'conduct-and-conflicts', 'anti-money-laundering', 'privacy-by-default', 'speak-up'] },
  { id: 'new-leader', title: 'Your First Year as a Leader', description: 'Seven films that take you from first one-to-one to first strategy.',
    ids: ['first-ninety-days', 'delegate-the-outcome', 'the-craft-of-feedback', 'the-difficult-conversation', 'quiet-authority', 'the-room-where-it-stalls', 'strategy-is-subtraction'] },
  { id: 'ai-foundations', title: 'AI Foundations', description: 'Understand the technology, use it well and know where it should stop.',
    ids: ['learning-machines', 'ask-better-questions', 'seeing-patterns', 'agents-at-work', 'human-in-the-loop', 'the-bias-audit', 'governing-ai'] },
  { id: 'how-money-moves', title: 'How Money Moves', description: 'Payments, liquidity and markets, from a card tap to a central bank.',
    ids: ['anatomy-of-a-payment', 'open-banking-in-practice', 'liquidity', 'currency', 'markets-after-midnight', 'inside-the-vault'] },
  { id: 'reliable-systems', title: 'Building Reliable Systems', description: 'For engineers who would like to sleep through the night.',
    ids: ['systems-that-bend', 'observability', 'incident', 'latency', 'event-driven', 'the-migration'] },
  { id: 'climate-and-finance', title: 'Climate and Finance', description: 'Where balance sheets meet a changing planet.',
    ids: ['net-zero-line-by-line', 'climate-risk-on-the-books', 'financing-the-transition', 'heat', 'water'] },
];
export const requiredIds = new Set(['information-security-essentials', 'conduct-and-conflicts', 'anti-money-laundering', 'privacy-by-default', 'speak-up', 'the-phish',
  'governing-ai', 'zero-trust', 'third-party-risk', 'basel-briefly', 'the-bias-audit', 'red-team', 'keys-and-ceremonies']);
/** Assigned directly to the demo user, with days until due. */
export const assignedIds: Record<string, number> = {
  'information-security-essentials': 9, 'conduct-and-conflicts': 21, 'anti-money-laundering': 21, 'privacy-by-default': 21, 'speak-up': 21, 'the-phish': 4,
};
export const expiring: Record<string, number> = { heat: 11, 'old-growth': 5, liquidity: 13, 'weather-report': 40 };
/** Needs a role the demo user does not hold, so the mock server never returns it. */
export const restricted: Record<string, string> = { succession: 'executive' };
/** Served as MPEG-DASH, at the true length of the shared stream. Everything else is HLS. */
export const dashIds = new Set(['the-checklist', 'designing-the-handover']);

/** id → fraction already watched */
export const seedHistory: Record<string, number> = {
  silicon: 0.62, 'the-difficult-conversation': 0.35, 'markets-after-midnight': 0.78, 'information-security-essentials': 0.41, 'agents-at-work': 0.18,
  'under-the-raised-floor': 0.52, 'net-zero-line-by-line': 0.27, 'leading-through-a-storm': 0.66, 'night-shift': 0.09, 'zero-trust': 0.44, belonging: 0.83,
  'the-model-and-the-market': 0.55, incident: 0.31, 'say-it-simply': 1, 'first-ninety-days': 1, 'learning-machines': 0.22,
};
export const seedWatchlist = ['the-migration', 'currency', 'old-growth', 'weather-report', 'negotiating-without-theatre', 'red-team', 'trust-at-scale', 'edge', 'synthetic',
  'water', 'mentors', 'the-new-branch', 'horizon-three'];

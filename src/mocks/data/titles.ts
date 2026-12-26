/**
 * Fictional catalogue. All titles, people and copy are original.
 * `scene` / `palette` name the shader and grade that `scripts/media/generate.mjs`
 * uses to render the title's stills and preview clip.
 */
export type SceneName =
  | 'ridges' | 'skyline' | 'ocean' | 'datacenter' | 'neural' | 'tower' | 'dunes' | 'silk'
  | 'aurora' | 'orbit' | 'highway' | 'bokeh' | 'vault' | 'circuit' | 'forest' | 'stage';
export type PaletteName =
  | 'ember' | 'dawn' | 'cobalt' | 'teal' | 'gold' | 'violet' | 'moss' | 'steel' | 'rose' | 'arctic';

export interface TitleSeed {
  id: string;
  title: string;
  description: string;
  speaker: string;
  role: string;
  minutes: number;
  scene: SceneName;
  palette: PaletteName;
  daysAgo: number;
  categories: string[];
  tags: string[];
}

export const CATEGORY = {
  lead: 'Leadership and Strategy',
  bank: 'Banking and Financial Services',
  tech: 'Technology and Engineering',
  ai: 'Artificial Intelligence',
  sec: 'Security and Compliance',
  comm: 'Communication and Culture',
  sus: 'Sustainability',
  ops: 'Operations and Customer',
} as const;
export type CategoryKey = keyof typeof CATEGORY;

type Row = [
  title: string, scene: SceneName, palette: PaletteName, minutes: number, daysAgo: number,
  speaker: string, role: string, tags: string, description: string, also?: CategoryKey,
];

const rows: Record<CategoryKey, Row[]> = {
  lead: [
    ['The Long View', 'ridges', 'dawn', 42, 6, 'Ingrid Solheim', 'Former expedition lead', 'Strategy,Vision,Reflective', 'An expedition leader and three chief executives compare notes on planning past the horizon you can see, and on knowing when to turn back.'],
    ['Deciding in the Dark', 'aurora', 'teal', 31, 19, 'Marcus Adeyemi', 'Decision scientist', 'Decisions,Risk,Practical', 'How strong teams commit when the data is thin, the clock is running and every option carries a cost.'],
    ['First Ninety Days', 'dunes', 'gold', 26, 44, 'Priya Raghunathan', 'Leadership coach', 'New managers,Practical', 'A field guide for new leaders: what to learn, what to leave alone, and the one promise worth making in week one.'],
    ['Quiet Authority', 'forest', 'moss', 24, 71, 'Tomasz Wilk', 'Executive coach', 'Presence,Reflective', 'Influence without volume. Four leaders show how listening, timing and restraint move a room.', 'comm'],
    ['Strategy Is Subtraction', 'silk', 'rose', 37, 12, 'Helena Voss', 'Strategy partner', 'Strategy,Focus', 'Most plans fail from addition. A working session on choosing what to stop, and saying it out loud.'],
    ['Crossing the Divide', 'ridges', 'ember', 48, 95, 'Ingrid Solheim', 'Former expedition lead', 'Change,Resilience', 'Two companies, one merger and eighteen months of hard conversations. The integration team tells it from the inside.'],
    ['The Room Where It Stalls', 'stage', 'cobalt', 22, 33, 'Dana Okafor', 'Operations director', 'Meetings,Practical', 'Why good proposals die in review, and how to design a decision meeting that ends with a decision.', 'comm'],
    ['Leading Through a Storm', 'ocean', 'steel', 39, 58, 'Rui Tavares', 'Crisis advisor', 'Crisis,Resilience', 'A minute-by-minute account of a service outage that reached the front page, and the leadership calls that ended it.', 'ops'],
    ['Horizon Three', 'orbit', 'arctic', 34, 3, 'Helena Voss', 'Strategy partner', 'Innovation,Vision', 'Funding the ideas that will not pay off this year, without starving the business that pays for them.'],
    ['Delegate the Outcome', 'highway', 'ember', 19, 120, 'Priya Raghunathan', 'Leadership coach', 'New managers,Practical', 'Hand over results instead of tasks. Three short scenes show where delegation usually breaks.'],
    ['Succession', 'tower', 'gold', 45, 82, 'Marcus Adeyemi', 'Decision scientist', 'Talent,Planning', 'Five years of planning for a single handover. How boards and teams prepare for the leader after this one.'],
    ['Trust at Scale', 'skyline', 'violet', 28, 27, 'Tomasz Wilk', 'Executive coach', 'Culture,Teams', 'What survives when a team of twelve becomes a division of twelve hundred.', 'comm'],
  ],
  bank: [
    ['Anatomy of a Payment', 'highway', 'cobalt', 33, 4, 'Leila Haddad', 'Payments architect', 'Payments,Explainer', 'Follow one card tap through authorisation, clearing and settlement, and meet the people who keep each step moving.', 'tech'],
    ['Liquidity', 'ocean', 'ember', 41, 15, 'Jonas Feld', 'Treasury lead', 'Treasury,Risk', 'Cash is calm until it is not. A treasury desk walks through one volatile week, hour by hour.'],
    ['The Credit Question', 'tower', 'steel', 29, 63, 'Amara Nwosu', 'Credit risk officer', 'Credit,Fundamentals', 'What a lender is really asking when it asks for your numbers, told through four real-world applications.'],
    ['Markets After Midnight', 'skyline', 'cobalt', 36, 9, 'Jonas Feld', 'Treasury lead', 'Markets,Trading', 'Overnight desks in three time zones pass the book around the world. One night, one position, no sleep.'],
    ['Inside the Vault', 'vault', 'steel', 44, 38, 'Leila Haddad', 'Payments architect', 'Custody,Security', 'Custody has moved from steel doors to key ceremonies. A rare look at how assets are held today.', 'sec'],
    ['Private Banking, Plainly', 'silk', 'gold', 25, 77, 'Camille Laurent', 'Client director', 'Wealth,Client', 'Suitability, discretion and the long relationship, explained without the jargon.', 'ops'],
    ['Basel, Briefly', 'stage', 'steel', 18, 102, 'Amara Nwosu', 'Credit risk officer', 'Regulation,Explainer', 'Capital, liquidity and leverage rules in under twenty minutes, with the reasons behind each one.', 'sec'],
    ['The New Branch', 'bokeh', 'gold', 23, 21, 'Camille Laurent', 'Client director', 'Retail,Client', 'Fewer counters, longer conversations. Three branches redesign themselves around advice.', 'ops'],
    ['Open Banking in Practice', 'circuit', 'cobalt', 35, 30, 'Leila Haddad', 'Payments architect', 'APIs,Payments', 'Consent, connectivity and what customers get back when data moves on their terms.', 'tech'],
    ['Pricing Risk', 'dunes', 'dawn', 38, 88, 'Amara Nwosu', 'Credit risk officer', 'Risk,Quantitative', 'From intuition to model and back again: how a price absorbs everything you do not know.'],
    ['Currency', 'orbit', 'gold', 47, 52, 'Jonas Feld', 'Treasury lead', 'Markets,Global', 'Exchange rates as a story about trade, trust and timing, from the harbour to the trading floor.'],
    ['Small Business, Big Moment', 'highway', 'gold', 27, 14, 'Camille Laurent', 'Client director', 'Lending,Client', 'Three founders, three first loans, and the relationship managers who said yes, no and not yet.'],
  ],
  tech: [
    ['Systems That Bend', 'tower', 'cobalt', 46, 2, 'Noor Rahman', 'Principal engineer', 'Architecture,Resilience', 'Resilience is a design choice. Engineers rebuild a platform so that failure becomes routine and boring.'],
    ['Latency', 'highway', 'violet', 32, 11, 'Kenji Watanabe', 'Performance engineer', 'Performance,Deep dive', 'Where the milliseconds go, and how one team won back four hundred of them.'],
    ['Under the Raised Floor', 'datacenter', 'cobalt', 40, 25, 'Sofia Lindqvist', 'Infrastructure lead', 'Infrastructure,Documentary', 'Power, cooling, cabling and calm. A night shift in the building where the internet lives.', 'ops'],
    ['The Migration', 'aurora', 'violet', 52, 36, 'Noor Rahman', 'Principal engineer', 'Cloud,Documentary', 'Nine hundred services, one weekend window, no second chances. The full story of a cloud move.'],
    ['Silicon', 'circuit', 'teal', 43, 8, 'Wen Zhao', 'Hardware architect', 'Hardware,Explainer', 'A chip from sand to system, narrated by the people who draw the smallest roads on earth.'],
    ['Reading Other People’s Code', 'neural', 'steel', 21, 66, 'Kenji Watanabe', 'Performance engineer', 'Craft,Practical', 'You will read far more than you write. Techniques for finding your footing in an unfamiliar system.'],
    ['Incident', 'datacenter', 'ember', 34, 17, 'Sofia Lindqvist', 'Infrastructure lead', 'Reliability,Crisis', 'The pager goes at 02:14. A blameless reconstruction of one outage, from first alert to final review.', 'ops'],
    ['Event-Driven', 'neural', 'cobalt', 37, 49, 'Noor Rahman', 'Principal engineer', 'Architecture,Deep dive', 'Streams, queues and the discipline of saying what happened instead of what to do.'],
    ['The Interface Contract', 'vault', 'cobalt', 26, 91, 'Wen Zhao', 'Hardware architect', 'APIs,Craft', 'Good APIs outlive their authors. How to version, deprecate and keep a promise.'],
    ['Observability', 'orbit', 'teal', 30, 74, 'Sofia Lindqvist', 'Infrastructure lead', 'Reliability,Practical', 'Logs, metrics and traces are the start. Learn to ask a running system a question it has never been asked.'],
    ['Edge', 'skyline', 'teal', 29, 5, 'Kenji Watanabe', 'Performance engineer', 'Infrastructure,Innovation', 'Compute moves out of the core and into the city. What changes when the server is on the same street.'],
    ['Refactoring a Legacy', 'forest', 'steel', 39, 110, 'Noor Rahman', 'Principal engineer', 'Craft,Change', 'Thirty years of business rules, no tests and a deadline. A patient way through old code.'],
  ],
  ai: [
    ['Learning Machines', 'neural', 'violet', 49, 1, 'Dr. Yara Mansour', 'Research director', 'Fundamentals,Documentary', 'From a single artificial neuron to systems that write, see and plan. The clearest hour you will spend on how it works.', 'tech'],
    ['Ask Better Questions', 'bokeh', 'violet', 20, 7, 'Theo Lindgren', 'Applied AI lead', 'Prompting,Practical', 'Getting useful work from language models starts with knowing what you want. Practical patterns, no tricks.', 'comm'],
    ['The Bias Audit', 'silk', 'steel', 35, 23, 'Dr. Yara Mansour', 'Research director', 'Ethics,Risk', 'An audit team opens up a lending model and follows each unfair outcome back to its source.', 'sec'],
    ['Agents at Work', 'circuit', 'violet', 33, 3, 'Theo Lindgren', 'Applied AI lead', 'Agents,Innovation', 'Software that plans, acts and checks itself. Where it helps today, and where a person still decides.', 'tech'],
    ['Seeing Patterns', 'dunes', 'rose', 28, 56, 'Hana Sato', 'Data scientist', 'Data,Explainer', 'Correlation, coincidence and causation in the wild, with a data scientist who has been fooled by all three.'],
    ['The Model and the Market', 'skyline', 'ember', 42, 18, 'Hana Sato', 'Data scientist', 'Finance,Quantitative', 'What happens when everyone trades on the same signal. A cautionary tale from the quant floor.', 'bank'],
    ['Human in the Loop', 'stage', 'rose', 25, 40, 'Theo Lindgren', 'Applied AI lead', 'Design,Ethics', 'Oversight that works in practice: when to interrupt, what to show, and how to keep people sharp.'],
    ['Synthetic', 'silk', 'violet', 31, 10, 'Dr. Yara Mansour', 'Research director', 'Data,Innovation', 'Training on data that never happened. The promise and the limits of synthetic datasets.'],
    ['Retrieval', 'datacenter', 'violet', 27, 29, 'Hana Sato', 'Data scientist', 'Architecture,Deep dive', 'Grounding answers in what your organisation already knows, and proving where each one came from.', 'tech'],
    ['Weather Report', 'aurora', 'arctic', 38, 47, 'Dr. Yara Mansour', 'Research director', 'Science,Documentary', 'Forecasters and machine learning share a control room during the biggest storm of the decade.', 'sus'],
    ['Governing AI', 'tower', 'violet', 36, 13, 'Theo Lindgren', 'Applied AI lead', 'Governance,Regulation', 'Inventories, risk tiers and review boards: building an approval path that people will use.', 'sec'],
    ['A Second Pair of Eyes', 'orbit', 'violet', 24, 61, 'Hana Sato', 'Data scientist', 'Health,Reflective', 'Radiologists and an imaging model learn to disagree productively.'],
  ],
  sec: [
    ['The Phish', 'ocean', 'cobalt', 16, 4, 'Mateo Rivas', 'Security educator', 'Awareness,Practical', 'One convincing email, one busy afternoon. Watch the attack unfold from both sides of the screen.'],
    ['Information Security Essentials', 'vault', 'cobalt', 22, 20, 'Mateo Rivas', 'Security educator', 'Mandatory,Fundamentals', 'Your annual essentials: passwords, devices, data handling and what to do in the first five minutes.'],
    ['Conduct and Conflicts', 'tower', 'dawn', 24, 24, 'Ruth Castellan', 'Compliance counsel', 'Mandatory,Ethics', 'Gifts, side interests and the grey areas between them, through six scenes drawn from real cases.', 'bank'],
    ['Anti-Money Laundering', 'bokeh', 'cobalt', 28, 26, 'Ruth Castellan', 'Compliance counsel', 'Mandatory,Regulation', 'Follow the money through shell companies and quiet accounts, and learn the signals that matter.', 'bank'],
    ['Privacy by Default', 'silk', 'teal', 23, 53, 'Ruth Castellan', 'Compliance counsel', 'Mandatory,Privacy', 'Collect less, keep it for less time, and explain it better. Data protection as a design habit.'],
    ['Zero Trust', 'datacenter', 'teal', 34, 16, 'Mateo Rivas', 'Security educator', 'Architecture,Deep dive', 'The network is not the perimeter any more. A practical route from policy to implementation.', 'tech'],
    ['Red Team', 'highway', 'rose', 41, 34, 'Mateo Rivas', 'Security educator', 'Testing,Documentary', 'Hired to break in. Four weeks with a team that finds the door nobody remembered.'],
    ['Speak Up', 'stage', 'ember', 17, 68, 'Ruth Castellan', 'Compliance counsel', 'Mandatory,Culture', 'Raising a concern, receiving one, and protecting the person who did.', 'comm'],
    ['Keys and Ceremonies', 'vault', 'gold', 30, 85, 'Leila Haddad', 'Payments architect', 'Cryptography,Explainer', 'Why a room of people still gathers in person to create a number nobody is allowed to see.', 'tech'],
    ['Third-Party Risk', 'orbit', 'ember', 26, 97, 'Ruth Castellan', 'Compliance counsel', 'Risk,Suppliers', 'You inherit your suppliers’ weak spots. How to assess, contract and monitor without slowing down.', 'ops'],
  ],
  comm: [
    ['Say It Simply', 'stage', 'violet', 21, 9, 'Dana Okafor', 'Operations director', 'Writing,Practical', 'Cut your next update in half and watch it land twice as well. Live rewrites of real messages.'],
    ['The Difficult Conversation', 'bokeh', 'rose', 27, 22, 'Tomasz Wilk', 'Executive coach', 'Feedback,Practical', 'Two actors, one script and five ways it can go. Practise the talk you have been putting off.', 'lead'],
    ['Storytelling with Data', 'dunes', 'violet', 32, 31, 'Hana Sato', 'Data scientist', 'Data,Presenting', 'A chart is an argument. Learn to find the point first and draw second.'],
    ['Across Time Zones', 'orbit', 'cobalt', 23, 46, 'Rui Tavares', 'Crisis advisor', 'Remote,Teams', 'Handovers, written decisions and the kindness of a good agenda, from teams that never share a morning.'],
    ['On Stage', 'stage', 'gold', 29, 59, 'Dana Okafor', 'Operations director', 'Presenting,Confidence', 'From shaking hands to standing still. A speaking coach works with three first-time presenters.'],
    ['Belonging', 'forest', 'gold', 33, 37, 'Priya Raghunathan', 'Leadership coach', 'Inclusion,Reflective', 'What people remember about the first time a team felt like theirs.', 'lead'],
    ['Negotiating Without Theatre', 'ocean', 'gold', 35, 72, 'Camille Laurent', 'Client director', 'Negotiation,Practical', 'Preparation, patience and a clear walk-away. No table-thumping required.', 'bank'],
    ['The Craft of Feedback', 'silk', 'ember', 19, 80, 'Tomasz Wilk', 'Executive coach', 'Feedback,Managers', 'Specific, timely and kind: a repeatable way to help someone get better.'],
    ['Mentors', 'ridges', 'violet', 30, 93, 'Ingrid Solheim', 'Former expedition lead', 'Talent,Reflective', 'Six pairs talk about the advice that stuck, and the advice they were right to ignore.', 'lead'],
    ['Rest Is a Strategy', 'aurora', 'rose', 25, 28, 'Marcus Adeyemi', 'Decision scientist', 'Wellbeing,Reflective', 'The science of recovery for people who are proud of being busy.'],
  ],
  sus: [
    ['Net Zero, Line by Line', 'forest', 'teal', 37, 12, 'Elin Bergström', 'Sustainability lead', 'Climate,Reporting', 'An analyst turns a public promise into a ledger, and finds the entries nobody wanted to make.'],
    ['Water', 'ocean', 'teal', 44, 41, 'Elin Bergström', 'Sustainability lead', 'Nature,Documentary', 'Every product has a river in it. Tracing one supply chain back to its source.', 'ops'],
    ['Financing the Transition', 'ridges', 'gold', 39, 18, 'Jonas Feld', 'Treasury lead', 'Finance,Climate', 'Green bonds, blended capital and the projects waiting for both.', 'bank'],
    ['The Circular Office', 'bokeh', 'moss', 20, 64, 'Elin Bergström', 'Sustainability lead', 'Practical,Culture', 'Repair, reuse and refuse. Small operational changes that add up across four hundred buildings.', 'ops'],
    ['Heat', 'dunes', 'ember', 46, 7, 'Rui Tavares', 'Crisis advisor', 'Climate,Documentary', 'Cities, grids and workers adapt to the hottest summer on record.'],
    ['Greener Code', 'circuit', 'moss', 24, 55, 'Kenji Watanabe', 'Performance engineer', 'Engineering,Practical', 'Efficient software is quiet software. Measuring and reducing the energy behind a request.', 'tech'],
    ['Old Growth', 'forest', 'dawn', 51, 33, 'Elin Bergström', 'Sustainability lead', 'Nature,Reflective', 'A slow film about a very old forest, and what patience looks like at that scale.'],
    ['Climate Risk on the Books', 'ridges', 'teal', 33, 76, 'Amara Nwosu', 'Credit risk officer', 'Risk,Reporting', 'Flood maps meet loan books. How lenders are learning to price a changing coastline.', 'bank'],
  ],
  ops: [
    ['The Customer at the Door', 'bokeh', 'ember', 22, 6, 'Camille Laurent', 'Client director', 'Service,Practical', 'Service recovery in real time: what to say first, what to fix first, and when to stop apologising.'],
    ['Flow', 'highway', 'teal', 31, 35, 'Dana Okafor', 'Operations director', 'Lean,Fundamentals', 'Queues, bottlenecks and the calm of limited work in progress, shown on a real operations floor.'],
    ['Night Shift', 'skyline', 'gold', 45, 15, 'Sofia Lindqvist', 'Infrastructure lead', 'People,Documentary', 'The people who hand the city back in working order each morning.'],
    ['Root Cause', 'neural', 'ember', 26, 50, 'Dana Okafor', 'Operations director', 'Quality,Practical', 'Stop at the first answer and the problem returns. Five investigations that kept going.', 'tech'],
    ['Supply Lines', 'ocean', 'dawn', 40, 43, 'Rui Tavares', 'Crisis advisor', 'Logistics,Global', 'A container ship, a closed canal and the planners who rerouted a season in a weekend.'],
    ['Designing the Handover', 'tower', 'teal', 18, 87, 'Priya Raghunathan', 'Leadership coach', 'Process,Teams', 'Work gets lost between teams, not within them. A better way to pass the baton.', 'comm'],
    ['Listening at Scale', 'aurora', 'cobalt', 28, 23, 'Camille Laurent', 'Client director', 'Research,Client', 'Turning ten thousand comments into three decisions, without losing the voices behind them.'],
    ['The Checklist', 'orbit', 'steel', 21, 69, 'Marcus Adeyemi', 'Decision scientist', 'Quality,Explainer', 'Borrowed from aviation, proven in surgery. Why the simplest tool is the hardest to adopt.'],
  ],
};

export const slug = (s: string) =>
  s.toLowerCase().replace(/[’'.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const titles: TitleSeed[] = (Object.keys(rows) as CategoryKey[]).flatMap((key) =>
  rows[key].map(([title, scene, palette, minutes, daysAgo, speaker, role, tags, description, also]) => ({
    id: slug(title), title, description, speaker, role, minutes, scene, palette, daysAgo,
    categories: [CATEGORY[key], ...(also ? [CATEGORY[also]] : [])],
    tags: tags.split(','),
  })),
);

/** Titles that rotate through the home hero; these also get 1920px stills and longer previews. */
export const featuredIds = ['the-long-view', 'learning-machines', 'systems-that-bend', 'heat', 'horizon-three'];

/** Order of scenes inside the shared adaptive stream; one scene per media segment. */
export const reelScenes: Array<[SceneName, PaletteName]> = [
  ['ridges', 'dawn'], ['skyline', 'cobalt'], ['ocean', 'ember'], ['datacenter', 'cobalt'],
  ['neural', 'violet'], ['tower', 'steel'], ['dunes', 'gold'], ['silk', 'rose'],
  ['aurora', 'teal'], ['orbit', 'arctic'], ['highway', 'ember'], ['bokeh', 'gold'],
  ['vault', 'steel'], ['circuit', 'teal'], ['forest', 'moss'], ['stage', 'violet'],
];
// 6.4s = 160 frames at 25fps = 300 AAC frames at 48kHz, so segments can be reordered without gaps.
export const REEL_SEGMENT_SECONDS = 6.4;

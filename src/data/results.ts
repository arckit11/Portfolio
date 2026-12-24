// Copied from the StayGone README, first run of 24 December 2026 (one seed per cell).
export type Kind = 'held' | 'live' | 'back' | 'left' | 'lost';
export type Cell = { kind: Kind; label: string; detail: string };
export type Scenario = { name: string; what: string; cells: [Cell, Cell, Cell] };

export const modes = [
  { name: 'Normal', how: 'Delete the database rows, the cache key and every copy once.' },
  { name: 'Retrying', how: 'The same steps, saved and retried until they succeed.' },
  { name: 'Guarded', how: 'A ledger of erased IDs, checked writes, a key per user for events, a second sweep and a read-back.' },
] as const;

const held: Cell = { kind: 'held', label: 'Held', detail: 'The design held.' };
const live: Cell = { kind: 'live', label: 'Held in live stores', detail: 'Live stores stayed clean, though erased users’ events stay readable in Kafka.' };
const back: Cell = { kind: 'back', label: '50 came back', detail: 'All 50 deleted users came back.' };
const lost: Cell = { kind: 'lost', label: '25 wrongly erased', detail: '25 users under a legal hold lost their data.' };
const left = (label: string, detail: string): Cell => ({ kind: 'left', label, detail });

export const scenarios: Scenario[] = [
  { name: 'Delayed event', what: 'A “ticket created” event arrives after the deletion.', cells: [back, back, held] },
  { name: 'Replay', what: 'A Kafka consumer is reset and replays old events.', cells: [back, back, held] },
  { name: 'Slow reader', what: 'A slow reader refills the cache after it was cleared.', cells: [back, back, held] },
  { name: 'Engine killed', what: 'The deletion engine is killed after each workflow step.', cells: [left('Partly left', 'Some data was left behind and the deletion never completed.'), live, held] },
  { name: 'Reply lost', what: 'Qdrant applies a delete but the reply is lost.', cells: [left('Copies left', 'It reported failure and left later copies behind.'), live, held] },
  { name: 'Store down', what: 'Qdrant is unreachable during the deletion.', cells: [left('Data left', 'It reported failure and left data behind.'), live, held] },
  { name: 'Dead letter', what: 'A dead-letter event is retried a day later.', cells: [back, back, held] },
  { name: 'Backup restore', what: 'A backup from before the deletion is restored.', cells: [back, back, held] },
  { name: 'Model migration', what: 'Embeddings are being copied to a new model’s collection during the deletion.', cells: [back, back, held] },
  { name: 'Legal hold', what: 'A legal hold arrives halfway through a deletion.', cells: [lost, lost, held] },
];

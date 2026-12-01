import type { Database } from '../../../src/shared/databases';
import type { InboxMessage } from '../../../src/shared/inbox';
import type { Block, Page } from '../../../src/shared/pages';
import type { TodoItem, TodoStatus } from '../../../src/shared/todos';

/** Made-up but realistic data for the control tool: real amounts of it, long names, accents. tests/unit/seed.test.ts checks VISION accepts all of it. */
const START = Date.UTC(2026, 10, 1, 9);
const LONG = 'Rewrite the whole landing page for the winter launch, including the long comparison table nobody wants to touch, before Friday';
const TASKS = ['Call the gestoría', 'Film the hook', 'Factura de diciembre para el cliente', 'Reply to Ștefan', LONG];
const STATUSES: TodoStatus[] = ['todo', 'doing', 'done'];

const times = <T>(count: number, make: (index: number) => T): T[] => Array.from({ length: count }, (_, index) => make(index));
const pick = <T>(list: T[], index: number): T => list[index % list.length] as T;

export const seedTodos: TodoItem[] = times(40, (i) => ({ id: `todo-${i}`, text: `${pick(TASKS, i)} ${i + 1}`, status: pick(STATUSES, i), createdAt: START + i }));

export const seedInbox: InboxMessage[] = times(25, (i) => ({ id: `inbox-${i}`, text: i === 3 ? `${LONG}\n\n${LONG}` : `${pick(TASKS, i)}?`, createdAt: START + i * 3_600_000, done: i % 4 === 0 }));

const block = (id: string, type: Block['type'], text: string, indent = 0): Block => ({ id, type, text, indent });

export const seedPages: Page[] = times(12, (i) => ({
  id: `page-${i}`,
  parentId: i < 4 ? null : `page-${i % 4}`,
  title: i === 1 ? LONG : pick(['Ideas', 'Guion del vídeo', 'Launch notes', 'Books'], i),
  icon: pick(['📓', '', '🎬'], i),
  cover: pick(['', 'blue'], i),
  favorite: i === 2,
  blocks: times(15, (n) => block(`page-${i}-${n}`, 'text', n % 5 === 0 ? LONG : pick(TASKS, n), n % 3)),
  createdAt: START,
  updatedAt: START + i,
}));

export const seedDatabases: Database[] = [
  {
    id: 'db-1',
    name: 'Clients and everything they asked for',
    properties: [
      { id: 'title', name: 'Name', type: 'title', options: [], width: 280 },
      { id: 'stage', name: 'Stage', type: 'select', width: 200, options: [{ id: 'new', name: 'New', color: 'blue' }, { id: 'won', name: 'Won', color: 'green' }] },
      { id: 'paid', name: 'Paid', type: 'number', options: [], width: 200 },
    ],
    rows: times(60, (i) => ({ id: `row-${i}`, cells: { title: `${pick(TASKS, i)} ${i}`, stage: pick(['new', 'won'], i), paid: i * 137.5 }, notes: '', createdAt: START + i })),
    layout: 'table',
    createdAt: START,
  },
];

/** File name in userData → what goes in it. */
export const seedFiles: Record<string, unknown> = { 'todos.json': seedTodos, 'inbox.json': seedInbox, 'pages.json': seedPages, 'databases.json': seedDatabases };

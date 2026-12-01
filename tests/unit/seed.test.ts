import { describe, expect, it } from 'vitest';
import { normalizeDatabases } from '../../src/shared/databases';
import { normalizeInbox } from '../../src/shared/inbox';
import { normalizePages } from '../../src/shared/pages';
import { normalizeTodos } from '../../src/shared/todos';
import { seedDatabases, seedInbox, seedPages, seedTodos } from '../e2e/fixtures/seed';

describe('control tool data', () => {
  it('is kept whole by VISION, so the screens really are full', () => {
    expect(normalizeTodos(seedTodos)).toEqual(seedTodos);
    expect(normalizeInbox(seedInbox)).toEqual(seedInbox);
    expect(normalizePages(seedPages)).toMatchObject(seedPages);
    expect(normalizeDatabases(seedDatabases)).toMatchObject(seedDatabases);
  });
});

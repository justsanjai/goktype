import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBackup, restoreBackup } from '../src/lib/storage/backup.ts';

function fakeStore(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

test('a backup holds only our values and comes back the same', () => {
  const progress = { lessons: { 'home-row-1': { stars: 3 } }, keys: {} };
  const text = makeBackup(fakeStore({ goktype_course_v1: JSON.stringify(progress), other_site: '"secret"' }));
  assert.ok(!text.includes('secret'));
  const store = fakeStore();
  assert.ok(restoreBackup(text, store));
  assert.deepEqual(JSON.parse(store.getItem('goktype_course_v1')!), progress);
});

test('anything that is not a backup changes nothing', () => {
  for (const text of ['', 'hello', '[]', 'null', '{"app":"goktype"}', '{"app":"other","data":{"goktype_course_v1":{}}}', '{"app":"goktype","data":{"goktype_course_v1":{"lessons":1}}}']) {
    const store = fakeStore();
    assert.equal(restoreBackup(text, store), false, text);
    assert.equal(store.length, 0);
  }
});

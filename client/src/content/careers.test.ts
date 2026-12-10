import assert from 'node:assert/strict';
import test from 'node:test';
import en from '../i18n/en.json';
import ru from '../i18n/ru.json';
import uz from '../i18n/uz.json';
import { careers } from './careers';
import { tools } from './tools';

test('careers: every path has known tools, unique tracks and translations', () => {
  for (const { id, tracks, tools: used } of careers) {
    assert.ok(tracks.length <= 6 && new Set(tracks).size === tracks.length, id);
    for (const name of used) assert.ok(tools[name], `${id}: ${name}`);
    for (const language of [uz, en, ru]) {
      const text = (language.careers as unknown as Record<string, { name?: string; about?: string }>)[id];
      assert.ok(text?.name && text.about, id);
    }
  }
  const used = new Set(careers.flatMap((c) => c.tools));
  for (const [name, tool] of Object.entries(tools)) {
    assert.ok(used.has(name), `unused tool ${name}`);
    assert.ok(tool.uz && tool.en && tool.ru, name);
  }
});

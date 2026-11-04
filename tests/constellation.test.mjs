import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGraph, walkPath } from '../js/constellation.js';

const LABELS = ['PM hub', 'Weekly email', 'Contractor brief', 'Brand rules', 'Session log', 'Decision', 'Open question', 'Person'];

test('graph is deterministic and in range', () => {
  const a = buildGraph(7, 200), b = buildGraph(7, 200);
  assert.deepEqual(a, b);
  assert.equal(a.nodes.length, 200);
  assert.ok(a.nodes.every(n => n.x >= 0 && n.x <= 1 && n.y >= 0 && n.y <= 1));
  assert.equal(a.links.length, 400);
});

test('every node has two outgoing links and a label cycling the note types', () => {
  const g = buildGraph(7, 40);
  g.nodes.forEach((n, i) => {
    assert.equal(g.links.filter(([from]) => from === i).length, 2);
    assert.equal(n.label, LABELS[i % LABELS.length]);
    assert.ok(n.r > 0);
  });
  assert.notDeepEqual(buildGraph(8, 40), g);
});

test('tiny graphs do not throw: one note has no links, two notes link to each other twice', () => {
  assert.deepEqual(buildGraph(7, 0), { nodes: [], links: [] });
  const one = buildGraph(7, 1);
  assert.equal(one.nodes.length, 1);
  assert.deepEqual(one.links, []);
  const two = buildGraph(7, 2);
  assert.deepEqual(two.links, [[0, 1], [0, 1], [1, 0], [1, 0]]);
  assert.equal(buildGraph(7, 3).links.length, 6);
  assert.deepEqual(walkPath(two, 0, 2), [0, 1]);
});

test('path has distinct nodes of the requested length', () => {
  const g = buildGraph(7, 200);
  const p = walkPath(g, 3, 8);
  assert.equal(p.length, 8);
  assert.equal(new Set(p).size, 8);
  assert.equal(p[0], 3);
});

test('walk survives a dead end', () => {
  const g = { nodes: [{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: .5, y: .5 }], links: [[0, 1], [1, 0]] };
  const p = walkPath(g, 0, 3);
  assert.deepEqual(new Set(p).size, 3);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SymbolKind, rangeContains, toTree, findEnclosingSymbols } = require('../src/symbols');
const { range } = require('./helpers');

const tree = [
  {
    name: 'Clase',
    kind: SymbolKind.Class,
    range: range(0, 0, 20, 1),
    children: [
      { name: 'campo', kind: SymbolKind.Field, range: range(1, 4, 1, 20) },
      { name: 'metodo()', kind: SymbolKind.Method, range: range(3, 4, 6, 5) },
      {
        name: 'Interna',
        kind: SymbolKind.Class,
        range: range(8, 4, 15, 5),
        children: [{ name: 'x()', kind: SymbolKind.Method, range: range(10, 8, 12, 9) }],
      },
    ],
  },
];

const names = ({ types, member }) => [...types.map((t) => t.name), member?.name ?? null];

test('rangeContains incluye los extremos', () => {
  const r = range(1, 4, 3, 2);
  assert.ok(rangeContains(r, { line: 1, character: 4 }));
  assert.ok(rangeContains(r, { line: 3, character: 2 }));
  assert.ok(!rangeContains(r, { line: 1, character: 3 }));
  assert.ok(!rangeContains(r, { line: 3, character: 3 }));
});

test('findEnclosingSymbols: cursor en la clase, fuera de cualquier miembro', () => {
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 0, character: 5 })), ['Clase', null]);
});

test('findEnclosingSymbols: cursor en un miembro', () => {
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 1, character: 8 })), [
    'Clase',
    'campo',
  ]);
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 4, character: 8 })), [
    'Clase',
    'metodo()',
  ]);
});

test('findEnclosingSymbols: cursor en una clase anidada', () => {
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 9, character: 0 })), [
    'Clase',
    'Interna',
    null,
  ]);
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 11, character: 9 })), [
    'Clase',
    'Interna',
    'x()',
  ]);
});

test('findEnclosingSymbols: cursor fuera de todo', () => {
  assert.deepEqual(names(findEnclosingSymbols(tree, { line: 30, character: 0 })), [null]);
});

test('toTree deja intacto un árbol jerárquico', () => {
  assert.equal(toTree(tree), tree);
  assert.deepEqual(toTree([]), []);
});

test('toTree reconstruye la jerarquía de una lista plana', () => {
  const flat = [
    { name: 'x()', kind: SymbolKind.Method, location: { range: range(10, 8, 12, 9) } },
    { name: 'Interna', kind: SymbolKind.Class, location: { range: range(8, 4, 15, 5) } },
    { name: 'Clase', kind: SymbolKind.Class, location: { range: range(0, 0, 20, 1) } },
  ];
  const [clase, ...rest] = toTree(flat);
  assert.equal(rest.length, 0);
  assert.equal(clase.children[0].name, 'Interna');
  assert.equal(clase.children[0].children[0].name, 'x()');
});

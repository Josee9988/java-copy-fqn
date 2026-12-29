'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SymbolKind, findEnclosingSymbols } = require('../src/symbols');
const { range } = require('./helpers');

const FIELD = 7;
const METHOD = 5;

/** Símbolo cuyo identificador empieza en `nameAt` (por defecto, donde la declaración). */
const symbol = (name, kind, declaration, children = [], nameAt = declaration.start) => ({
  name,
  kind,
  range: declaration,
  selectionRange: { start: nameAt, end: nameAt },
  children,
});

const tree = [
  symbol('com.ejemplo', SymbolKind.Package, range(0, 0, 0, 20)),
  symbol('Clase', SymbolKind.Class, range(0, 0, 20, 1), [
    symbol('campo', FIELD, range(1, 4, 1, 20)),
    symbol('metodo()', METHOD, range(3, 4, 6, 5)),
    symbol('Interna', SymbolKind.Class, range(8, 4, 15, 5), [
      symbol('x()', METHOD, range(10, 8, 12, 9)),
    ]),
  ]),
];

const names = ({ types, member }) => [...types.map((t) => t.name), member?.name ?? null];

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

test('findEnclosingSymbols: los extremos de la declaración cuentan', () => {
  const memberAt = (line, character) =>
    findEnclosingSymbols(tree, { line, character }).member?.name;
  assert.equal(memberAt(3, 4), 'metodo()');
  assert.equal(memberAt(6, 5), 'metodo()');
  assert.equal(memberAt(3, 3), undefined);
  assert.equal(memberAt(6, 6), undefined);
});

test('findEnclosingSymbols: distingue los atributos de `int a, b;`', () => {
  const line = range(1, 4, 1, 13);
  const fields = [
    symbol('a', FIELD, line, [], { line: 1, character: 8 }),
    symbol('b', FIELD, line, [], { line: 1, character: 11 }),
  ];
  const memberAt = (character) => findEnclosingSymbols(fields, { line: 1, character }).member?.name;
  assert.equal(memberAt(5), 'a'); // sobre `int`
  assert.equal(memberAt(8), 'a');
  assert.equal(memberAt(11), 'b');
});

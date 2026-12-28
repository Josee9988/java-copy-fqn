'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SymbolKind } = require('../src/symbols');
const { buildReference, asJavadocLink } = require('../src/reference');

const method = (name) => ({ name, kind: SymbolKind.Method });
const base = { pkg: 'com.ejemplo', types: ['MiClase'], includeParams: true };

test('clase', () => {
  assert.equal(buildReference({ ...base, member: null }), 'com.ejemplo.MiClase');
});

test('paquete por defecto', () => {
  assert.equal(buildReference({ ...base, pkg: '', member: null }), 'MiClase');
});

test('atributo', () => {
  const member = { name: 'campo', kind: SymbolKind.Field };
  assert.equal(buildReference({ ...base, member }), 'com.ejemplo.MiClase#campo');
});

test('método y constructor llevan los tipos de sus parámetros', () => {
  assert.equal(
    buildReference({ ...base, member: method('f(String, int)') }),
    'com.ejemplo.MiClase#f(String, int)',
  );
  assert.equal(buildReference({ ...base, member: method('f()') }), 'com.ejemplo.MiClase#f()');

  const constructor = { name: 'MiClase(int)', kind: SymbolKind.Constructor };
  assert.equal(
    buildReference({ ...base, member: constructor }),
    'com.ejemplo.MiClase#MiClase(int)',
  );
});

test('includeParams: false omite los parámetros', () => {
  const reference = buildReference({
    ...base,
    includeParams: false,
    member: method('f(String, int)'),
  });
  assert.equal(reference, 'com.ejemplo.MiClase#f');
});

test('clases anidadas se separan con punto', () => {
  const reference = buildReference({ ...base, types: ['Outer', 'Inner'], member: null });
  assert.equal(reference, 'com.ejemplo.Outer.Inner');
});

test('las variables de tipo de la clase contenedora se resuelven', () => {
  const reference = buildReference({
    ...base,
    types: ['Caja<T extends Number>'],
    member: method('guardar(T)'),
  });
  assert.equal(reference, 'com.ejemplo.Caja#guardar(Number)');
});

test('asJavadocLink envuelve en {@link} o {@linkplain}', () => {
  assert.equal(asJavadocLink('a.B#c(int)'), '{@link a.B#c(int)}');
  assert.equal(asJavadocLink('a.B', 'linkplain'), '{@linkplain a.B}');
});

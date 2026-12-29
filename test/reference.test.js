'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { buildReference, asJavadocLink } = require('../src/reference');

const base = { pkg: 'com.ejemplo', types: ['MiClase'] };

test('clase', () => {
  assert.equal(buildReference(base), 'com.ejemplo.MiClase');
});

test('paquete por defecto', () => {
  assert.equal(buildReference({ ...base, pkg: '' }), 'MiClase');
});

test('atributo', () => {
  assert.equal(buildReference({ ...base, member: 'campo' }), 'com.ejemplo.MiClase#campo');
});

test('método y constructor llevan los tipos de sus parámetros', () => {
  assert.equal(
    buildReference({ ...base, member: 'f(String, int)' }),
    'com.ejemplo.MiClase#f(String, int)',
  );
  assert.equal(buildReference({ ...base, member: 'f()' }), 'com.ejemplo.MiClase#f()');
  assert.equal(
    buildReference({ ...base, member: 'MiClase(int)' }),
    'com.ejemplo.MiClase#MiClase(int)',
  );
});

test('includeParams: false omite los parámetros', () => {
  const reference = buildReference({
    ...base,
    includeParams: false,
    member: 'f(String, int)',
  });
  assert.equal(reference, 'com.ejemplo.MiClase#f');
});

test('clases anidadas se separan con punto', () => {
  const reference = buildReference({ ...base, types: ['Outer', 'Inner'] });
  assert.equal(reference, 'com.ejemplo.Outer.Inner');
});

test('las variables de tipo de la clase contenedora se resuelven', () => {
  const reference = buildReference({
    ...base,
    types: ['Caja<T extends Number>'],
    member: 'guardar(T)',
  });
  assert.equal(reference, 'com.ejemplo.Caja#guardar(Number)');
});

test('asJavadocLink envuelve en {@link} o {@linkplain}', () => {
  assert.equal(asJavadocLink('a.B#c(int)'), '{@link a.B#c(int)}');
  assert.equal(asJavadocLink('a.B', 'linkplain'), '{@linkplain a.B}');
});

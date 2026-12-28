'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parsePackage,
  eraseGenerics,
  simpleName,
  parseTypeVars,
  parseParams,
} = require('../src/java-syntax');

test('parsePackage lee el paquete e ignora comentarios', () => {
  assert.equal(parsePackage('package com.ejemplo.jose;\n\npublic class A {}'), 'com.ejemplo.jose');
  assert.equal(
    parsePackage('/* package falso; */\n// package otro;\npackage a.b ;\nclass A {}'),
    'a.b',
  );
});

test('parsePackage devuelve cadena vacía en el paquete por defecto', () => {
  assert.equal(parsePackage('public class A {}'), '');
});

test('eraseGenerics soporta anidamiento', () => {
  assert.equal(eraseGenerics('Map<String, List<X>>'), 'Map');
  assert.equal(eraseGenerics('int[]'), 'int[]');
});

test('simpleName deja solo el identificador', () => {
  assert.equal(simpleName('foo(String, int)'), 'foo');
  assert.equal(simpleName('Caja<T>'), 'Caja');
  assert.equal(simpleName('campo'), 'campo');
});

test('parseTypeVars devuelve el borrado de cada variable', () => {
  assert.deepEqual(parseTypeVars('Caja<K extends Comparable<K>, V>'), {
    K: 'Comparable',
    V: 'Object',
  });
  assert.deepEqual(parseTypeVars('<A extends B & C>'), { A: 'B' });
  assert.deepEqual(parseTypeVars('Plana'), {});
});

test('parseParams quita genéricos y respeta arrays y varargs', () => {
  assert.deepEqual(parseParams('foo()'), []);
  assert.deepEqual(parseParams('foo(String, int)'), ['String', 'int']);
  assert.deepEqual(parseParams('foo(Map<String, List<X>>, int[])'), ['Map', 'int[]']);
  assert.deepEqual(parseParams('foo(String...)'), ['String...']);
});

test('parseParams devuelve null si no es un método', () => {
  assert.equal(parseParams('campo'), null);
});

test('parseParams sustituye variables de tipo por su borrado', () => {
  assert.deepEqual(parseParams('maximo(T, T) <T extends Comparable<T>>'), [
    'Comparable',
    'Comparable',
  ]);
  assert.deepEqual(parseParams('f(T[], U...) <T, U extends A & B>'), ['Object[]', 'A...']);
  assert.deepEqual(parseParams('procesar(List<T>) <T>'), ['List']);
});

test('parseParams usa las variables de las clases contenedoras', () => {
  assert.deepEqual(parseParams('guardar(T)', { T: 'Number' }), ['Number']);
});

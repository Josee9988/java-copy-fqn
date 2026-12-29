'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePackage, simpleName, parseTypeVars, parseParams } = require('../src/java-syntax');

test('parsePackage lee el paquete e ignora comentarios', () => {
  assert.equal(parsePackage('package com.ejemplo.jose;\n\npublic class A {}'), 'com.ejemplo.jose');
  assert.equal(
    parsePackage('/* package falso; */\n// package otro;\npackage a.b ;\nclass A {}'),
    'a.b',
  );
});

test('parsePackage admite anotaciones (package-info.java) y letras no ASCII', () => {
  assert.equal(parsePackage('@Deprecated\n@Generated("x")\npackage a.b;'), 'a.b');
  assert.equal(parsePackage('package com.españa;'), 'com.españa');
});

test('parsePackage no confunde el contenido de una cadena con la declaración', () => {
  assert.equal(parsePackage('class A { String s = "; package falso;"; }'), '');
});

test('parsePackage devuelve cadena vacía en el paquete por defecto', () => {
  assert.equal(parsePackage('public class A {}'), '');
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
  assert.deepEqual(parseTypeVars('Año<Ñ>'), { Ñ: 'Object' });
});

test('parseTypeVars resuelve límites que son otra variable', () => {
  assert.deepEqual(parseTypeVars('<A extends Number, B extends A>'), { A: 'Number', B: 'Number' });
  assert.deepEqual(parseTypeVars('<U extends T>', { T: 'Number' }), { T: 'Number', U: 'Number' });
});

test('parseParams quita genéricos y respeta arrays y varargs', () => {
  assert.deepEqual(parseParams('foo()'), []);
  assert.deepEqual(parseParams('foo(String, int)'), ['String', 'int']);
  assert.deepEqual(parseParams('foo(Map<String, List<X>>, int[])'), ['Map', 'int[]']);
  assert.deepEqual(parseParams('foo(String...)'), ['String...']);
  assert.deepEqual(parseParams('foo(A<X>.B<Y>)'), ['A.B']);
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

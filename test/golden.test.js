'use strict';

/**
 * Test "dorado": usa la respuesta real que dio el servidor de Java (`redhat.java`) para
 * `fixtures/MiClase.java` y comprueba qué se copiaría con el cursor en cada elemento.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePackage } = require('../src/java-syntax');
const { findEnclosingSymbols } = require('../src/symbols');
const { buildReference } = require('../src/reference');
const { loadMiClase, positionOf } = require('./helpers');

const { source, symbols } = loadMiClase();
const pkg = parsePackage(source);

const referenceAt = (needle) => {
  const { types, member } = findEnclosingSymbols(symbols, positionOf(source, needle));
  return buildReference({ pkg, types: types.map((t) => t.name), member: member?.name });
};

const P = 'com.ejemplo.jose.MiClase';

const cases = [
  ['public class MiClase', P],
  ['MAXIMO = 10', `${P}#MAXIMO`],
  ['private String miAtributo', `${P}#miAtributo`],
  ['ancho, alto', `${P}#ancho`],
  ['alto;', `${P}#alto`],
  ['public MiClase() {', `${P}#MiClase()`],
  ['public MiClase(String miAtributo) {', `${P}#MiClase(String)`],
  ['public MiClase(String miAtributo, int contador)', `${P}#MiClase(String, int)`],
  ['public int miMetodo(String nombre, int veces)', `${P}#miMetodo(String, int)`],
  ['public int miMetodo(String nombre) {', `${P}#miMetodo(String)`],
  ['public void sinParametros()', `${P}#sinParametros()`],
  ['public <T> T procesar(', `${P}#procesar(List, Map)`],
  ['public <N extends Number', `${P}#encadenar(Number, Number)`],
  ['public String unir(', `${P}#unir(String, String...)`],
  ['public int[] duplicar(', `${P}#duplicar(int[])`],
  ['public static class Caja<T extends Number>', `${P}.Caja`],
  ['public void guardar(T valor)', `${P}.Caja#guardar(Number)`],
  ['public T obtener()', `${P}.Caja#obtener()`],
  ['public static class Interna', `${P}.Interna`],
  ['public Interna(long id)', `${P}.Interna#Interna(long)`],
  ['public class MasInterna', `${P}.Interna.MasInterna`],
  ['public String describir(Object o)', `${P}.Interna.MasInterna#describir(Object)`],
  ['return nombre.length() * veces', `${P}#miMetodo(String, int)`],
];

for (const [needle, expected] of cases) {
  test(`cursor en «${needle}» → ${expected.replace(P, 'MiClase')}`, () => {
    assert.equal(referenceAt(needle), expected);
  });
}

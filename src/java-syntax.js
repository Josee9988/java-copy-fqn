'use strict';

/**
 * Utilidades de texto sobre sintaxis Java. No dependen de VS Code.
 *
 * Los identificadores se delimitan por exclusión, no con `\w`: Java admite `Año` o `com.españa`.
 */

const COMMENTS = /\/\*[\s\S]*?\*\/|\/\/.*/g;

/** `package a.b;` al principio del fichero, quizá precedido de anotaciones (`package-info.java`). */
const PACKAGE = /^(?:\s*@[^\s(@]+(?:\s*\([^)]*\))?)*\s*package\s+([^;]+);/;

/**
 * Paquete declarado en el fuente, o `''` si es el paquete por defecto.
 * @param {string} source
 */
function parsePackage(source) {
  const match = PACKAGE.exec(source.replace(COMMENTS, ' '));
  return match ? match[1].replace(/\s+/g, '') : '';
}

/**
 * Parte por las comas de nivel superior: `A, B<C, D>` → `['A', 'B<C, D>']`.
 * @param {string} text
 */
function splitTopLevel(text) {
  const parts = [''];
  let depth = 0;
  for (const char of text) {
    if (char === '<') depth++;
    else if (char === '>') depth--;

    if (char === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += char;
  }
  return parts.map((part) => part.trim()).filter(Boolean);
}

/**
 * Borrado de genéricos: `Map<String, List<X>>` → `Map`.
 * @param {string} type
 * @returns {string}
 */
function eraseGenerics(type) {
  const erased = type.replace(/<[^<>]*>/g, ''); // los más internos, que no contienen otros
  return erased === type ? type.trim() : eraseGenerics(erased);
}

/**
 * Identificador de un símbolo: `Caja<T>` → `Caja`, `foo(int)` → `foo`.
 * @param {string} symbolName
 */
function simpleName(symbolName) {
  return symbolName.split(/[<(]/, 1)[0].trim();
}

/**
 * Añade a `outerVars` las variables de tipo que declara `text`, cada una con su borrado:
 * el de su primer límite, u `Object` si no tiene.
 *
 * `Caja<K extends Comparable<K>, V>` → `{ K: 'Comparable', V: 'Object' }`
 *
 * @param {string} text
 * @param {Record<string, string>} [outerVars] Variables visibles desde fuera.
 */
function parseTypeVars(text, outerVars = {}) {
  const vars = { ...outerVars };
  const declaration = /<(.*)>/s.exec(text)?.[1] ?? '';
  for (const typeVar of splitTopLevel(declaration)) {
    const [name, bounds = 'Object'] = typeVar.split(/\s+extends\s+(.*)/s);
    const firstBound = eraseGenerics(bounds.split('&')[0]);
    vars[name] = vars[firstBound] ?? firstBound;
  }
  return vars;
}

/**
 * Tipos de los parámetros de un método o constructor, tal y como los espera Javadoc en `{@link}`:
 * sin genéricos y con las variables de tipo reemplazadas por su borrado.
 *
 * `procesar(List<T>, T[]) <T>` → `['List', 'Object[]']`
 *
 * @param {string} signature Nombre del símbolo, p. ej. `maximo(T, T) <T extends Comparable<T>>`.
 * @param {Record<string, string>} [outerVars] Variables de tipo de las clases contenedoras.
 * @returns {string[] | null} `null` si el nombre no tiene paréntesis (no es un método).
 */
function parseParams(signature, outerVars) {
  const match = /\((.*)\)(.*)/s.exec(signature);
  if (!match) return null;

  const [, params, declaration] = match;
  const vars = parseTypeVars(declaration, outerVars);
  return splitTopLevel(params).map((param) =>
    eraseGenerics(param).replace(/^[^[.]+/, (/** @type {string} */ name) => vars[name] ?? name),
  );
}

module.exports = { parsePackage, simpleName, parseTypeVars, parseParams };

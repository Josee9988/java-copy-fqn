'use strict';

/**
 * Utilidades de texto sobre sintaxis Java. No dependen de VS Code.
 */

/** Quita los comentarios `//` y `/* *\/` para poder analizar el código con regex. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n\r]*/g, ' ');
}

/** Paquete declarado en el fuente, o `''` si es el paquete por defecto. */
function parsePackage(source) {
  const match = /(?:^|[\s;])package\s+([\w.\s]+?)\s*;/.exec(stripComments(source));
  return match ? match[1].replace(/\s+/g, '') : '';
}

/**
 * Contenido del primer par `<...>` de `text` (con anidamiento), o `null` si no hay.
 * `Map<String, List<X>> m` → `String, List<X>`
 */
function firstAngleContent(text) {
  const open = text.indexOf('<');
  if (open === -1) return null;
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '<') depth++;
    else if (text[i] === '>' && --depth === 0) return text.slice(open + 1, i);
  }
  return null;
}

/** Borrado de genéricos: `Map<String, List<X>>` → `Map`. */
function eraseGenerics(text) {
  let result = '';
  let depth = 0;
  for (const char of text) {
    if (char === '<') depth++;
    else if (char === '>') depth = Math.max(0, depth - 1);
    else if (depth === 0) result += char;
  }
  return result;
}

/** Parte por las comas de nivel superior: `A, B<C, D>` → `['A', ' B<C, D>']`. */
function splitTopLevel(text) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of text) {
    if (char === '<') depth++;
    else if (char === '>') depth = Math.max(0, depth - 1);
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  if (current.trim() !== '') parts.push(current);
  return parts;
}

/** Identificador de un símbolo: `Caja<T>` → `Caja`, `foo(int)` → `foo`. */
function simpleName(symbolName) {
  const withoutGenerics = eraseGenerics(symbolName);
  const paren = withoutGenerics.indexOf('(');
  return (paren === -1 ? withoutGenerics : withoutGenerics.slice(0, paren)).trim();
}

/**
 * Variables de tipo declaradas en `text` y su borrado: el primer límite, u `Object` si no tiene.
 * `Caja<K extends Comparable<K>, V>` → `{ K: 'Comparable', V: 'Object' }`
 * @returns {Record<string, string>}
 */
function parseTypeVars(text) {
  /** @type {Record<string, string>} */
  const vars = {};
  const declaration = firstAngleContent(text);
  if (declaration === null) return vars;

  for (const part of splitTopLevel(declaration)) {
    const match = /^\s*(\w+)(?:\s+extends\s+([\s\S]+))?$/.exec(part);
    if (!match) continue;
    const firstBound = match[2] ? eraseGenerics(match[2].split('&')[0]).trim() : '';
    vars[match[1]] = firstBound || 'Object';
  }
  return vars;
}

/**
 * Tipos de los parámetros de un método o constructor, tal y como los espera Javadoc en `{@link}`:
 * sin genéricos y con las variables de tipo reemplazadas por su borrado.
 *
 * `procesar(List<T>, int[]) <T>` → `['List', 'int[]']`
 *
 * @param {string} signature Nombre del símbolo, p. ej. `maximo(T, T) <T extends Comparable<T>>`.
 * @param {Record<string, string>} [outerVars] Variables de tipo de las clases contenedoras.
 * @returns {string[] | null} `null` si el nombre no tiene paréntesis (no es un método).
 */
function parseParams(signature, outerVars = {}) {
  const open = signature.indexOf('(');
  const close = signature.lastIndexOf(')');
  if (open === -1 || close < open) return null;

  const vars = { ...outerVars, ...parseTypeVars(signature.slice(close + 1)) };
  const params = eraseGenerics(signature.slice(open + 1, close)).trim();
  if (params === '') return [];

  return params.split(',').map((param) => {
    const type = param.trim();
    return type.replace(/^\w+/, (name) => vars[name] ?? name);
  });
}

module.exports = {
  parsePackage,
  eraseGenerics,
  simpleName,
  parseTypeVars,
  parseParams,
};

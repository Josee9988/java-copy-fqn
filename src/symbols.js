'use strict';

/**
 * Navegación por el árbol de símbolos que devuelve el servidor de Java. No depende de VS Code.
 *
 * @typedef {{ line: number, character: number }} Position
 * @typedef {{ start: Position, end: Position }} Range
 * @typedef {object} DocSymbol Subconjunto de `vscode.DocumentSymbol`.
 * @property {string} name
 * @property {number} kind
 * @property {Range} range Toda la declaración, incluidos su Javadoc y su cuerpo.
 * @property {Range} selectionRange Solo el identificador.
 * @property {DocSymbol[]} [children]
 */

/** Valores de `vscode.SymbolKind` que nos interesan (se copian para no depender de la API). */
const SymbolKind = { Package: 3, Class: 4, Enum: 9, Interface: 10, Struct: 22 };

const TYPE_KINDS = new Set([
  SymbolKind.Class,
  SymbolKind.Enum,
  SymbolKind.Interface,
  SymbolKind.Struct,
]);

/**
 * ¿Está `a` antes que `b`, o en el mismo sitio?
 * @param {Position} a
 * @param {Position} b
 */
function isAtOrBefore(a, b) {
  return a.line < b.line || (a.line === b.line && a.character <= b.character);
}

/**
 * Símbolo de `symbols` que contiene `position`. En `int a, b;` ambos atributos ocupan el mismo
 * rango, así que gana el último cuyo identificador empieza antes del cursor.
 * @param {DocSymbol[]} symbols
 * @param {Position} position
 */
function symbolAt(symbols, position) {
  const hits = symbols.filter(
    ({ kind, range }) =>
      kind !== SymbolKind.Package &&
      isAtOrBefore(range.start, position) &&
      isAtOrBefore(position, range.end),
  );
  return hits.findLast((hit) => isAtOrBefore(hit.selectionRange.start, position)) ?? hits[0];
}

/**
 * Símbolos que rodean `position`: la cadena de tipos contenedores (`Outer`, `Inner`…)
 * y, si el cursor está dentro de uno, el miembro (método, atributo…).
 *
 * @param {DocSymbol[]} symbols
 * @param {Position} position
 * @returns {{ types: DocSymbol[], member?: DocSymbol }}
 */
function findEnclosingSymbols(symbols, position) {
  const types = [];
  let hit = symbolAt(symbols, position);
  while (hit && TYPE_KINDS.has(hit.kind)) {
    types.push(hit);
    hit = symbolAt(hit.children ?? [], position);
  }
  return { types, member: hit };
}

module.exports = { SymbolKind, findEnclosingSymbols };

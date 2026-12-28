'use strict';

/**
 * Navegación por el árbol de símbolos que devuelve el servidor de Java. No depende de VS Code.
 *
 * @typedef {{ line: number, character: number }} Position
 * @typedef {{ start: Position, end: Position }} Range
 * @typedef {{ name: string, kind: number, range: Range, children?: DocSymbol[] }} DocSymbol
 */

/** Valores de `vscode.SymbolKind` que nos interesan (se copian para no depender de la API). */
const SymbolKind = {
  Class: 4,
  Method: 5,
  Property: 6,
  Field: 7,
  Constructor: 8,
  Enum: 9,
  Interface: 10,
  Constant: 13,
  EnumMember: 21,
  Struct: 22,
};

const TYPE_KINDS = new Set([
  SymbolKind.Class,
  SymbolKind.Interface,
  SymbolKind.Enum,
  SymbolKind.Struct,
]);

const MEMBER_KINDS = new Set([
  SymbolKind.Method,
  SymbolKind.Constructor,
  SymbolKind.Field,
  SymbolKind.Property,
  SymbolKind.Constant,
  SymbolKind.EnumMember,
]);

/** ¿`position` cae dentro de `range` (extremos incluidos)? */
function rangeContains(range, position) {
  const { start, end } = range;
  const afterStart =
    position.line > start.line ||
    (position.line === start.line && position.character >= start.character);
  const beforeEnd =
    position.line < end.line || (position.line === end.line && position.character <= end.character);
  return afterStart && beforeEnd;
}

/**
 * Devuelve símbolos jerárquicos. Si el servidor responde con la lista plana antigua
 * (`SymbolInformation[]`), reconstruye el árbol por contención de rangos.
 *
 * @param {any[]} symbols
 * @returns {DocSymbol[]}
 */
function toTree(symbols) {
  if (symbols.length === 0 || 'range' in symbols[0]) return symbols;

  const nodes = symbols
    .map((s) => ({ name: s.name, kind: s.kind, range: s.location.range, children: [] }))
    .sort(
      (a, b) =>
        a.range.start.line - b.range.start.line ||
        a.range.start.character - b.range.start.character,
    );

  const roots = [];
  const ancestors = [];
  for (const node of nodes) {
    while (ancestors.length && !rangeContains(ancestors.at(-1).range, node.range.start)) {
      ancestors.pop();
    }
    (ancestors.length ? ancestors.at(-1).children : roots).push(node);
    ancestors.push(node);
  }
  return roots;
}

/**
 * Símbolos que rodean `position`: la cadena de tipos contenedores (`Outer`, `Inner`…)
 * y, si el cursor está dentro de uno, el miembro (método, atributo…).
 *
 * @param {DocSymbol[]} symbols
 * @param {Position} position
 * @returns {{ types: DocSymbol[], member: DocSymbol | null }}
 */
function findEnclosingSymbols(symbols, position) {
  const types = [];
  let level = symbols;

  for (;;) {
    const hit = level.find(
      (s) =>
        rangeContains(s.range, position) && (TYPE_KINDS.has(s.kind) || MEMBER_KINDS.has(s.kind)),
    );
    if (!hit) return { types, member: null };
    if (!TYPE_KINDS.has(hit.kind)) return { types, member: hit };

    types.push(hit);
    level = hit.children ?? [];
  }
}

module.exports = { SymbolKind, rangeContains, toTree, findEnclosingSymbols };

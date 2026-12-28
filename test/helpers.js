'use strict';

const fs = require('node:fs');
const path = require('node:path');

const fixture = (name) => path.join(__dirname, 'fixtures', name);

/** Fuente de `MiClase.java` y la respuesta real del servidor de Java para ese fichero. */
function loadMiClase() {
  return {
    source: fs.readFileSync(fixture('MiClase.java'), 'utf8'),
    symbols: JSON.parse(fs.readFileSync(fixture('MiClase.symbols.json'), 'utf8')),
  };
}

/** Posición (línea, columna) donde empieza la primera aparición de `needle` en `source`. */
function positionOf(source, needle) {
  const index = source.indexOf(needle);
  if (index === -1) throw new Error(`No se encontró "${needle}" en el fuente`);
  const before = source.slice(0, index).split('\n');
  return { line: before.length - 1, character: before.at(-1).length };
}

const range = (startLine, startChar, endLine, endChar) => ({
  start: { line: startLine, character: startChar },
  end: { line: endLine, character: endChar },
});

module.exports = { loadMiClase, positionOf, range };

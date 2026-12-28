'use strict';

const { SymbolKind } = require('./symbols');
const { simpleName, parseTypeVars, parseParams } = require('./java-syntax');

/**
 * Construye el nombre completo: `paquete.Clase`, `paquete.Clase#atributo`
 * o `paquete.Clase#metodo(Tipo, Tipo)`.
 *
 * @param {object} input
 * @param {string} input.pkg Paquete (`''` si es el por defecto).
 * @param {string[]} input.types Nombres de los tipos contenedores, de fuera adentro,
 *   tal como los da el servidor (p. ej. `['Outer', 'Caja<T extends Number>']`).
 * @param {{ name: string, kind: number } | null} input.member Miembro, si el cursor está en uno.
 * @param {boolean} input.includeParams Añadir los tipos de los parámetros a métodos y constructores.
 */
function buildReference({ pkg, types, member, includeParams }) {
  const typePath = types.map(simpleName).join('.');
  const typeRef = pkg ? `${pkg}.${typePath}` : typePath;
  if (!member) return typeRef;

  const reference = `${typeRef}#${simpleName(member.name)}`;
  const isCallable = member.kind === SymbolKind.Method || member.kind === SymbolKind.Constructor;
  if (!isCallable || !includeParams) return reference;

  const outerVars = Object.assign({}, ...types.map(parseTypeVars));
  const params = parseParams(member.name, outerVars) ?? [];
  return `${reference}(${params.join(', ')})`;
}

/** `com.x.A#b()` → `{@link com.x.A#b()}` (o `{@linkplain …}`). */
function asJavadocLink(reference, tag = 'link') {
  return `{@${tag} ${reference}}`;
}

module.exports = { buildReference, asJavadocLink };

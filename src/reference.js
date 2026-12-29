'use strict';

const { simpleName, parseTypeVars, parseParams } = require('./java-syntax');

/**
 * Construye el nombre completo: `paquete.Clase`, `paquete.Clase#atributo`
 * o `paquete.Clase#metodo(Tipo, Tipo)`.
 *
 * @param {object} input
 * @param {string} input.pkg Paquete (`''` si es el por defecto).
 * @param {string[]} input.types Nombres de los tipos contenedores, de fuera adentro,
 *   tal como los da el servidor (p. ej. `['Outer', 'Caja<T extends Number>']`).
 * @param {string} [input.member] Nombre del miembro según el servidor, p. ej. `guardar(T)`.
 * @param {boolean} [input.includeParams] Añadir los tipos de los parámetros a los métodos.
 */
function buildReference({ pkg, types, member, includeParams = true }) {
  const typePath = types.map(simpleName).join('.');
  const typeRef = pkg ? `${pkg}.${typePath}` : typePath;
  if (!member) return typeRef;

  const reference = `${typeRef}#${simpleName(member)}`;
  if (!includeParams) return reference;

  /** @type {Record<string, string>} */
  const noVars = {};
  const typeVars = types.reduce((vars, type) => parseTypeVars(type, vars), noVars);
  const params = parseParams(member, typeVars);
  return params ? `${reference}(${params.join(', ')})` : reference;
}

/**
 * `com.x.A#b()` → `{@link com.x.A#b()}` (o `{@linkplain …}`).
 * @param {string} reference
 * @param {string} [tag]
 */
function asJavadocLink(reference, tag = 'link') {
  return `{@${tag} ${reference}}`;
}

module.exports = { buildReference, asJavadocLink };

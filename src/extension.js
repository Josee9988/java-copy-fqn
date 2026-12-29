'use strict';

const path = require('node:path');
const vscode = require('vscode');
const { parsePackage } = require('./java-syntax');
const { findEnclosingSymbols } = require('./symbols');
const { buildReference, asJavadocLink } = require('./reference');

/** @typedef {{ uri: vscode.Uri, position: vscode.Position }} Place */

const settings = () => vscode.workspace.getConfiguration('javaCopyFqn');

/**
 * Nombre completo de la clase que da nombre al fichero (o del paquete, en `package-info.java`).
 * @param {vscode.TextDocument} document
 */
function fileReference(document) {
  const pkg = parsePackage(document.getText());
  const name = path.posix.parse(document.uri.path).name;
  if (name === 'package-info') return pkg;
  return buildReference({ pkg, types: [name] });
}

/**
 * Dónde se declara lo que hay en `place`; `undefined` si no hay nada que resolver ahí.
 * @param {Place} place
 * @returns {Promise<Place | undefined>}
 */
async function findDeclaration({ uri, position }) {
  /** @type {(vscode.Location | vscode.LocationLink)[] | undefined} */
  const definitions = await vscode.commands.executeCommand(
    'vscode.executeDefinitionProvider',
    uri,
    position,
  );
  const target = definitions?.[0];
  if (!target) return undefined;
  if ('uri' in target) return { uri: target.uri, position: target.range.start };

  const range = target.targetSelectionRange ?? target.targetRange;
  return { uri: target.targetUri, position: range.start };
}

/**
 * Nombre completo del símbolo que rodea a `place`; `undefined` si el servidor de Java no da
 * símbolos (sigue cargando o no está instalado).
 * @param {Place} place
 */
async function referenceAt({ uri, position }) {
  /** @type {vscode.DocumentSymbol[] | undefined} */
  const symbols = await vscode.commands.executeCommand('vscode.executeDocumentSymbolProvider', uri);
  if (!symbols?.length) return undefined;

  const document = await vscode.workspace.openTextDocument(uri);
  const { types, member } = findEnclosingSymbols(symbols, position);
  if (types.length === 0) return fileReference(document);

  return buildReference({
    pkg: parsePackage(document.getText()),
    types: types.map((type) => type.name),
    member: member?.name,
    includeParams: settings().get('includeMethodParameters', true),
  });
}

/**
 * Nombre completo de lo que señala el cursor: en un uso (una llamada, un tipo…), el elemento
 * al que apunta; si no señala nada, el que lo rodea.
 * @param {Place} cursor
 */
async function referenceAtCursor(cursor) {
  const declaration = await findDeclaration(cursor);
  return (declaration && (await referenceAt(declaration))) ?? referenceAt(cursor);
}

/** @param {string} text */
async function copyToClipboard(text) {
  await vscode.env.clipboard.writeText(text);
  vscode.window.setStatusBarMessage(`$(copy) Copiado: ${text}`, 4000);
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
  /** @typedef {(reference: string) => string} Format */

  /** @type {Format} */
  const asIs = (reference) => reference;
  /** @type {Format} */
  const asLink = (reference) => asJavadocLink(reference, settings().get('javadocTag', 'link'));

  /** @param {Format} format */
  const copyAtCursor = (format) => async () => {
    const editor = vscode.window.activeTextEditor;
    if (editor?.document.languageId !== 'java') return;

    const { document } = editor;
    const cursor = { uri: document.uri, position: editor.selection.active };
    const reference = await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Window, title: 'Resolviendo FQN…' },
      () => referenceAtCursor(cursor),
    );

    await copyToClipboard(format(reference ?? fileReference(document)));
    if (reference === undefined) {
      vscode.window.showWarningMessage(
        'El servidor de Java no responde (¿está cargado "Language Support for Java"?). Se copió solo la clase del fichero.',
      );
    }
  };

  /** @param {Format} format */
  const copyFile = (format) => async (/** @type {vscode.Uri | undefined} */ uri) => {
    if (!uri) return; // sin fichero elegido en el explorador, p. ej. desde un atajo propio
    const document = await vscode.workspace.openTextDocument(uri);
    await copyToClipboard(format(fileReference(document)));
  };

  context.subscriptions.push(
    vscode.commands.registerCommand('javaCopyFqn.copy', copyAtCursor(asIs)),
    vscode.commands.registerCommand('javaCopyFqn.copyLink', copyAtCursor(asLink)),
    vscode.commands.registerCommand('javaCopyFqn.copyFile', copyFile(asIs)),
    vscode.commands.registerCommand('javaCopyFqn.copyFileLink', copyFile(asLink)),
  );
}

module.exports = { activate };

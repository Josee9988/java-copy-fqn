'use strict';

const path = require('node:path');
const vscode = require('vscode');
const { parsePackage } = require('./java-syntax');
const { toTree, findEnclosingSymbols } = require('./symbols');
const { buildReference, asJavadocLink } = require('./reference');

const settings = () => vscode.workspace.getConfiguration('javaCopyFqn');

/** Nombre completo de la clase de un fichero `.java` (la que da nombre al fichero). */
async function referenceFromFile(uri) {
  const bytes = await vscode.workspace.fs.readFile(uri);
  const pkg = parsePackage(Buffer.from(bytes).toString('utf8'));
  const className = path.basename(uri.fsPath, '.java');
  return pkg ? `${pkg}.${className}` : className;
}

/**
 * Nombre completo del símbolo bajo el cursor, según el servidor de Java.
 * @returns {Promise<{ reference: string, degraded: boolean }>} `degraded` indica que el servidor
 *   no devolvió símbolos (aún está cargando) y solo se pudo resolver la clase del fichero.
 */
async function referenceAtCursor(editor) {
  const { document, selection } = editor;
  /** @type {any[] | undefined} */
  const rawSymbols = await vscode.commands.executeCommand(
    'vscode.executeDocumentSymbolProvider',
    document.uri,
  );
  const { types, member } = findEnclosingSymbols(toTree(rawSymbols ?? []), selection.active);

  if (types.length === 0) {
    return { reference: await referenceFromFile(document.uri), degraded: true };
  }
  const reference = buildReference({
    pkg: parsePackage(document.getText()),
    types: types.map((type) => type.name),
    member,
    includeParams: settings().get('includeMethodParameters', true),
  });
  return { reference, degraded: false };
}

async function copyToClipboard(text) {
  await vscode.env.clipboard.writeText(text);
  vscode.window.setStatusBarMessage(`$(copy) Copiado: ${text}`, 4000);
}

/** @param {vscode.ExtensionContext} context */
function activate(context) {
  const asLink = (reference) => asJavadocLink(reference, settings().get('javadocTag', 'link'));
  const asIs = (reference) => reference;

  const copyAtCursor = (format) => async () => {
    const editor = vscode.window.activeTextEditor;
    if (editor?.document.languageId !== 'java') return;

    const { reference, degraded } = await referenceAtCursor(editor);
    await copyToClipboard(format(reference));
    if (degraded) {
      vscode.window.showWarningMessage(
        'No se pudo leer la estructura del fichero (¿está cargado "Language Support for Java"?). Se copió solo la clase.',
      );
    }
  };

  const copyFileClass = (format) => async (uri) => {
    if (uri) await copyToClipboard(format(await referenceFromFile(uri)));
  };

  const commands = {
    'javaCopyFqn.copy': copyAtCursor(asIs),
    'javaCopyFqn.copyLink': copyAtCursor(asLink),
    'javaCopyFqn.copyFile': copyFileClass(asIs),
    'javaCopyFqn.copyFileLink': copyFileClass(asLink),
  };
  for (const [id, handler] of Object.entries(commands)) {
    context.subscriptions.push(vscode.commands.registerCommand(id, handler));
  }
}

module.exports = { activate };

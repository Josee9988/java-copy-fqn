'use strict';

/**
 * Prueba `activate()` con una API de VS Code simulada: comandos, portapapeles y ajustes.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const { loadMiClase, positionOf } = require('./helpers');

const { source, symbols } = loadMiClase();
const METHOD = 'public int miMetodo(String nombre, int veces)';
const METHOD_REF = 'com.ejemplo.jose.MiClase#miMetodo(String, int)';
const uriOf = (file) => ({ path: `/proyecto/src/com/ejemplo/jose/${file}` });
const javaUri = uriOf('MiClase.java');

/** Crea una instancia de la extensión conectada a un `vscode` simulado. */
function setup({
  uri = javaUri,
  text = source,
  cursorOn = METHOD,
  languageId = 'java',
  documentSymbols = symbols,
  definitions = [],
  config = {},
} = {}) {
  const state = { clipboard: '', status: '', warnings: [], handlers: {} };
  const documents = new Map([
    [javaUri, { languageId: 'java', uri: javaUri, getText: () => source }],
    [uri, { languageId, uri, getText: () => text }],
  ]);
  const providers = {
    'vscode.executeDefinitionProvider': () => definitions,
    'vscode.executeDocumentSymbolProvider': (target) => (target === javaUri ? documentSymbols : []),
  };

  const vscode = {
    commands: {
      registerCommand: (id, handler) => ((state.handlers[id] = handler), { dispose() {} }),
      executeCommand: async (id, ...args) => providers[id](...args),
    },
    env: { clipboard: { writeText: async (value) => (state.clipboard = value) } },
    ProgressLocation: { Window: 10 },
    window: {
      withProgress: (_options, task) => task(),
      activeTextEditor: {
        document: documents.get(uri),
        selection: { active: positionOf(text, cursorOn) },
      },
      setStatusBarMessage: (message) => (state.status = message),
      showWarningMessage: (message) => state.warnings.push(message),
    },
    workspace: {
      getConfiguration: () => ({ get: (key, fallback) => config[key] ?? fallback }),
      openTextDocument: async (target) => documents.get(target),
    },
  };

  // `extension.js` hace require('vscode'): lo servimos desde el simulado.
  const load = Module._load;
  Module._load = (request, ...args) => (request === 'vscode' ? vscode : load(request, ...args));
  try {
    delete require.cache[require.resolve('../src/extension')];
    require('../src/extension').activate({ subscriptions: [] });
  } finally {
    Module._load = load;
  }
  return state;
}

test('registra los cuatro comandos', () => {
  const { handlers } = setup();
  assert.deepEqual(Object.keys(handlers).sort(), [
    'javaCopyFqn.copy',
    'javaCopyFqn.copyFile',
    'javaCopyFqn.copyFileLink',
    'javaCopyFqn.copyLink',
  ]);
});

test('copy: copia el nombre del símbolo bajo el cursor y lo anuncia', async () => {
  const state = setup();
  await state.handlers['javaCopyFqn.copy']();
  assert.equal(state.clipboard, METHOD_REF);
  assert.match(state.status, /Copiado/);
  assert.deepEqual(state.warnings, []);
});

test('copy: sobre un uso, copia el elemento declarado en otro fichero', async () => {
  const start = positionOf(source, 'miMetodo(String nombre, int veces)');
  const usage = {
    uri: uriOf('OtraClase.java'),
    text: 'package com.ejemplo.jose;\nclass OtraClase { int x = new MiClase().miMetodo("a", 1); }',
    cursorOn: 'miMetodo',
  };
  const location = { uri: javaUri, range: { start } };
  const link = { targetUri: javaUri, targetRange: { start }, targetSelectionRange: { start } };

  for (const definition of [location, link]) {
    const state = setup({ ...usage, definitions: [definition] });
    await state.handlers['javaCopyFqn.copy']();
    assert.equal(state.clipboard, METHOD_REF);
  }
});

test('copy: en la línea del paquete copia la clase del fichero, sin avisos', async () => {
  const state = setup({ cursorOn: 'package com' });
  await state.handlers['javaCopyFqn.copy']();
  assert.equal(state.clipboard, 'com.ejemplo.jose.MiClase');
  assert.deepEqual(state.warnings, []);
});

test('copyLink: lo envuelve en {@link}', async () => {
  const state = setup();
  await state.handlers['javaCopyFqn.copyLink']();
  assert.equal(state.clipboard, `{@link ${METHOD_REF}}`);
});

test('ajuste javadocTag: linkplain', async () => {
  const state = setup({ config: { javadocTag: 'linkplain' } });
  await state.handlers['javaCopyFqn.copyLink']();
  assert.equal(state.clipboard, `{@linkplain ${METHOD_REF}}`);
});

test('ajuste includeMethodParameters: false', async () => {
  const state = setup({ config: { includeMethodParameters: false } });
  await state.handlers['javaCopyFqn.copy']();
  assert.equal(state.clipboard, 'com.ejemplo.jose.MiClase#miMetodo');
});

test('sin símbolos (servidor cargando): copia la clase del fichero y avisa', async () => {
  const state = setup({ documentSymbols: [] });
  await state.handlers['javaCopyFqn.copy']();
  assert.equal(state.clipboard, 'com.ejemplo.jose.MiClase');
  assert.equal(state.warnings.length, 1);
});

test('no hace nada si el editor activo no es Java', async () => {
  const state = setup({ languageId: 'plaintext' });
  await state.handlers['javaCopyFqn.copy']();
  assert.equal(state.clipboard, '');
});

test('menú del explorador: copia la clase del fichero', async () => {
  const state = setup();
  await state.handlers['javaCopyFqn.copyFile'](javaUri);
  assert.equal(state.clipboard, 'com.ejemplo.jose.MiClase');
  await state.handlers['javaCopyFqn.copyFileLink'](javaUri);
  assert.equal(state.clipboard, '{@link com.ejemplo.jose.MiClase}');
});

test('menú del explorador: en package-info.java copia el paquete', async () => {
  const uri = uriOf('package-info.java');
  const state = setup({ uri, text: 'package com.ejemplo.jose;', cursorOn: 'package' });
  await state.handlers['javaCopyFqn.copyFile'](uri);
  assert.equal(state.clipboard, 'com.ejemplo.jose');
});

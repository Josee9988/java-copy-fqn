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
const javaUri = { fsPath: '/proyecto/src/com/ejemplo/jose/MiClase.java' };

/** Crea una instancia de la extensión conectada a un `vscode` simulado. */
function setup({
  cursorOn = METHOD,
  languageId = 'java',
  documentSymbols = symbols,
  config = {},
} = {}) {
  const state = { clipboard: '', status: '', warnings: [], handlers: {} };

  const vscode = {
    commands: {
      registerCommand: (id, handler) => ((state.handlers[id] = handler), { dispose() {} }),
      executeCommand: async () => documentSymbols,
    },
    env: { clipboard: { writeText: async (text) => (state.clipboard = text) } },
    window: {
      activeTextEditor: {
        document: { languageId, uri: javaUri, getText: () => source },
        selection: { active: positionOf(source, cursorOn) },
      },
      setStatusBarMessage: (text) => (state.status = text),
      showWarningMessage: (text) => state.warnings.push(text),
    },
    workspace: {
      getConfiguration: () => ({ get: (key, fallback) => config[key] ?? fallback }),
      fs: { readFile: async () => Buffer.from(source) },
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

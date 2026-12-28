<p align="center"><img src="images/icon.png" width="110" alt="Java Copy FQN"></p>

<h1 align="center">Java Copy FQN</h1>

<p align="center">El <b>Copy Qualified Name</b> de Eclipse, para VS Code.<br>
Cursor sobre una clase, método o atributo → un atajo → el nombre completo en tu portapapeles.</p>

![Uso: clic derecho sobre un método y Copy FQN](images/usage-menu.png)

## Uso

1. Pon el cursor sobre una clase, un método o un atributo de un `.java`.
2. Pulsa **`Ctrl+Alt+C`** (`Cmd+Alt+C` en Mac), o clic derecho → **Copy FQN**.
3. Pega donde quieras.

| Acción                          | Atajo              | Resultado                                                |
| ------------------------------- | ------------------ | -------------------------------------------------------- |
| **Copy FQN**                    | `Ctrl+Alt+C`       | `com.ejemplo.jose.MiClase#miMetodo(String, int)`         |
| **Copy FQN as Javadoc {@link}** | `Ctrl+Alt+Shift+C` | `{@link com.ejemplo.jose.MiClase#miMetodo(String, int)}` |

También están en la paleta de comandos (`Ctrl+Shift+P` → _Copy FQN_) y en el menú contextual del explorador sobre un `.java` (copia la clase del fichero).

![Qué se copia según el cursor](images/usage-results.png)

## Instalación

Necesitas Node y [Language Support for Java™ by Red Hat](https://marketplace.visualstudio.com/items?itemName=redhat.java), que es quien le dice a la extensión qué hay bajo el cursor. Sin él solo se copia la clase del fichero.

```bash
npm install
npm run package   # pasa formato, lint, tipos y tests antes de empaquetar
code --install-extension java-copy-fqn-0.2.0.vsix
```

![Instalación desde terminal](images/install.png)

> Alternativa sin terminal: vista **Extensions** → menú `…` → **Install from VSIX…**

## Ajustes

| Ajuste                                | Por defecto |                                                                                                                          |
| ------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| `javaCopyFqn.includeMethodParameters` | `true`      | Añade `(String, int)` a métodos y constructores. Los genéricos se borran (`List<String>` → `List`), como espera Javadoc. |
| `javaCopyFqn.javadocTag`              | `link`      | `link` o `linkplain`.                                                                                                    |

¿Otro atajo? Cámbialo en _Keyboard Shortcuts_ buscando `javaCopyFqn`.

## Desarrollo

```bash
npm install
npm run check    # formato + lint + tipos + tests
npm test         # solo los tests
```

Pulsa `F5` para abrir una ventana de VS Code con la extensión cargada (`Run Extension on .example` abre además el proyecto de prueba, si lo tienes).

```
src/
  extension.js    # comandos de VS Code: lee el cursor y escribe en el portapapeles
  symbols.js      # localiza el símbolo bajo el cursor en el árbol del servidor de Java
  reference.js    # construye `paquete.Clase#miembro(Tipos)` y el `{@link}`
  java-syntax.js  # utilidades de texto: paquete, genéricos, variables de tipo
test/             # unitarios + "dorado" con la respuesta real de redhat.java
```

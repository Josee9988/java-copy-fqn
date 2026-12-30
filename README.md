<p align="center"><img src="images/icon.png" width="110" alt="Icono de Java Copy FQN"></p>

<h1 align="center">Java Copy FQN</h1>

<p align="center">El <b>Copy Qualified Name</b> de Eclipse, para VS Code.<br>
Cursor sobre una clase, método o atributo → un atajo → su nombre completo en el portapapeles.</p>

![Con el cursor en miMetodo, la barra de estado muestra: Copiado: com.ejemplo.jose.MiClase#miMetodo(String, int)](images/usage-copied.png)

## Uso

Pon el cursor sobre un elemento de un `.java`, en su declaración o donde se use, y:

| Comando                         | Atajo              | Copia                                                    |
| ------------------------------- | ------------------ | -------------------------------------------------------- |
| **Copy FQN**                    | `Ctrl+Alt+C`       | `com.ejemplo.jose.MiClase#miMetodo(String, int)`         |
| **Copy FQN as Javadoc {@link}** | `Ctrl+Alt+Shift+C` | `{@link com.ejemplo.jose.MiClase#miMetodo(String, int)}` |

En Mac, `Cmd` en lugar de `Ctrl`. Con el ratón, los dos están en el clic derecho:

![Menú contextual del editor con Copy FQN y Copy FQN as Javadoc {@link}](images/usage-menu.png)

También en la paleta de comandos y en el clic derecho sobre un `.java` del explorador, que copia su clase.

### Qué se copia

| Cursor en…                                    | Resultado                                        |
| --------------------------------------------- | ------------------------------------------------ |
| Una clase, interfaz, enum, record o anotación | `com.ejemplo.jose.MiClase`                       |
| Una clase anidada                             | `com.ejemplo.jose.MiClase.Interna`               |
| Un atributo o constante                       | `com.ejemplo.jose.MiClase#miAtributo`            |
| Un método                                     | `com.ejemplo.jose.MiClase#miMetodo(String, int)` |
| Un constructor                                | `com.ejemplo.jose.MiClase#MiClase(String)`       |
| Una llamada, como `lista.add(x)`              | `java.util.List#add(Object)`                     |
| Cualquier otro punto dentro de un método      | Ese método                                       |

Los genéricos se borran (`List<String>` → `List`, `T extends Number` → `Number`), como espera Javadoc.

> **¿Y el _Copy Fully Qualified Name_ de Red Hat?** Copia `com.ejemplo.jose.MiClase.miMetodo`: sin `#` ni parámetros, así que no sirve para un `{@link}` ni distingue sobrecargas.

## Instalación

Necesitas [Language Support for Java™ by Red Hat](https://marketplace.visualstudio.com/items?itemName=redhat.java), que es quien sabe qué hay bajo el cursor. Sin él solo se copia la clase del fichero.

Busca **Java Copy FQN** en la vista **Extensions**, o desde la terminal:

```bash
code --install-extension josee9988.java-copy-fqn
```

### Desde el código

Requiere Node 22 o superior:

```bash
npm install
npm run package
code --install-extension java-copy-fqn.vsix
```

O, en lugar del último comando, desde la vista **Extensions** → `…` → **Install from VSIX…**:

<img src="images/install.png" width="640" alt="Menú de la vista Extensions con la opción Install from VSIX…">

## Ajustes

| Ajuste                                | Por defecto | Descripción                                           |
| ------------------------------------- | ----------- | ----------------------------------------------------- |
| `javaCopyFqn.includeMethodParameters` | `true`      | Añade `(String, int)` a métodos y constructores.      |
| `javaCopyFqn.javadocTag`              | `link`      | Etiqueta de Javadoc que se usa: `link` o `linkplain`. |

Los atajos se cambian en _Keyboard Shortcuts_, buscando `javaCopyFqn`.

## Desarrollo

`npm run check` pasa formato, lint, tipos y tests. `F5` abre un VS Code con la extensión cargada.

```
src/
  extension.js    # comandos: pregunta al servidor de Java y escribe en el portapapeles
  symbols.js      # localiza el símbolo que rodea a una posición
  reference.js    # construye `paquete.Clase#miembro(Tipos)` y el `{@link}`
  java-syntax.js  # utilidades de texto: paquete, genéricos, variables de tipo
test/             # unitarios y casos sobre la respuesta real del servidor de Java
```

## Licencia

[MIT](LICENSE)

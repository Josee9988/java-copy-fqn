# Changelog

## 0.3.0

- Sobre un uso (una llamada, un tipo, un import…) se copia el elemento al que apunta, también del JDK y de librerías. Antes se copiaba el método que lo rodeaba.
- En `int a, b;` se distingue cada atributo.
- Se resuelven los límites encadenados (`<N extends Number, M extends N>`).
- Se admiten paquetes, tipos y variables de tipo con letras no ASCII (`com.españa`, `Año`).
- `package-info.java` copia el paquete.
- Se usa el contenido del editor aunque el fichero no esté guardado.
- Indicador de progreso mientras el servidor de Java arranca, y sin avisos falsos en las líneas `package` e `import`.

## 0.2.0

- Copiar el nombre completo (`paquete.Clase#miembro`) de la clase, método o atributo bajo el cursor.
- Variante `{@link …}` / `{@linkplain …}` para Javadoc.
- Atajos `Ctrl+Alt+C` y `Ctrl+Alt+Shift+C`, menú contextual del editor y del explorador.
- Los tipos de los parámetros se copian con borrado de genéricos y de variables de tipo.

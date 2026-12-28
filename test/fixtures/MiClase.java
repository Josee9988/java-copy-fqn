package com.ejemplo.jose;

import java.util.List;
import java.util.Map;

/**
 * Clase de ejemplo para probar Java Copy FQN.
 */
public class MiClase {

    public static final int MAXIMO = 10;

    private String miAtributo;
    private int contador;

    public MiClase() {
        this("sin nombre");
    }

    public MiClase(String miAtributo) {
        this.miAtributo = miAtributo;
    }

    public MiClase(String miAtributo, int contador) {
        this.miAtributo = miAtributo;
        this.contador = contador;
    }

    public int miMetodo(String nombre, int veces) {
        return nombre.length() * veces;
    }

    // Sobrecarga: mismo nombre, otros parámetros
    public int miMetodo(String nombre) {
        return miMetodo(nombre, 1);
    }

    public void sinParametros() {
        contador++;
    }

    // Genéricos: debe copiarse con borrado -> procesar(List, Map)
    public <T> T procesar(List<T> elementos, Map<String, List<T>> indice) {
        return elementos.isEmpty() ? null : elementos.get(0);
    }

    // Varargs y arrays
    public String unir(String separador, String... partes) {
        return String.join(separador, partes);
    }

    public int[] duplicar(int[] valores) {
        int[] r = new int[valores.length];
        for (int i = 0; i < valores.length; i++) {
            r[i] = valores[i] * 2;
        }
        return r;
    }

    public String getMiAtributo() {
        return miAtributo;
    }

    /** Clase genérica: guardar(T) debe copiarse como guardar(Number) */
    public static class Caja<T extends Number> {

        private T valor;

        public void guardar(T valor) {
            this.valor = valor;
        }

        public T obtener() {
            return valor;
        }
    }

    /** Clase anidada: debe salir com.ejemplo.jose.MiClase.Interna */
    public static class Interna {

        private final long id;

        public Interna(long id) {
            this.id = id;
        }

        public long getId() {
            return id;
        }

        /** Clase anidada dos niveles: MiClase.Interna.MasInterna */
        public class MasInterna {
            public String describir(Object o) {
                return "id=" + id + " " + o;
            }
        }
    }
}

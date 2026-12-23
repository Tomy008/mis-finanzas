# Mis Finanzas 2027

App web instalable para llevar finanzas personales en pesos colombianos. Aparta primero metas, gastos fijos y deudas, y muestra cuánto se puede gastar hoy.

Está hecha con HTML, CSS y JavaScript, sin librerías ni servidor.

## Privacidad

Los datos se guardan en el teléfono, en IndexedDB. La app no los envía a ninguna parte. La política de seguridad de `index.html` solo permite conectarse a Google Sheets, y solo para leer, cuando la persona conecta su hoja desde Plan. El enlace de esa hoja se guarda en el teléfono y no va en este repositorio. Este repositorio contiene solo el código.

Al borrar la app o los datos del sitio se pierden los registros. Para evitarlo está **Ajustes > Guardar copia de seguridad**. No subas esa copia a este repositorio, porque es público.

## Instalar en iPhone

1. Abre la página en Safari.
2. Toca Compartir y luego Agregar a inicio.
3. Deja encendido Abrir como app web y toca Agregar.
4. Ábrela desde su ícono. Después de la primera vez funciona sin internet.

## Publicar

En GitHub, entra a **Settings > Pages**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`.

## Archivos

| Archivo | Qué hace |
|---|---|
| `calc.js` | Los cálculos y las reglas, sin tocar la pantalla |
| `app.js` | Pantallas, formularios y navegación |
| `formas.js` | Montañas y gráficas generadas en SVG |
| `hoja.js` | Lectura de una pestaña publicada de Google Sheets |
| `almacen.js` | Guardado en el teléfono y archivos de copia |
| `instalar.js` | Pantalla de instalación y registro del uso sin internet |
| `sw.js` | Guarda la app para abrirla sin internet |
| `app.css` | Estilos y paletas |

Antes de subir un cambio, corre las pruebas y actualiza la versión. Sin el segundo paso, los teléfonos siguen con la versión anterior.

```
node pruebas/calculo.test.js
node pruebas/hoja.test.js
node pruebas/version.js
```

## Créditos

Tipografía Mona Sans, de GitHub, con licencia SIL Open Font License 1.1. Íconos Phosphor, con licencia MIT. Los textos completos están en `LICENCIAS.txt`.

# Contactos de Google desde el Panel

Script de Apps Script que mantiene los contactos de Google de **info@contaxbolivia.com** al día con la Base de Datos del Panel (`crm-contax/bdclientes`). Reemplaza a «Sincronizar Contactos» del proyecto viejo **SGBD-Begins**, que leía la hoja `ContactosImportar` de «02 Base de Datos GENERAL - CONTAX».

- Nombre del contacto: `ESTADO/RUBRO- NOMBRE` (igual que antes). El RUBRO sale de «Brinda Servicios A».
- ESTADO: en el sistema viejo la fórmula miraba la columna equivocada (el costo) y siempre salía `0`. Con `usarEstado: false` se mantiene `0`; con `true` usa «Estado Usuario» (C, E/C, C/I/S, L/N) y renombra los contactos la primera vez.
- Repartidores Yango: sigue leyendo `RIDERSActivosMTG` y `RIDERSActivosMTGCbba` (R:S) → `<contacto CONTAX o N/C>/Y - Nombre`.
- Crea los que faltan y corrige el nombre si cambió; nunca borra. Corre a diario a las 2 AM; si se acaba el tiempo, sigue a los 2 minutos.

## Instalación (una sola vez, con la cuenta info@contaxbolivia.com)
1. script.google.com → **Nuevo proyecto** → nombre «CONTACTOS NUMMEROS».
2. ⚙️ Configuración del proyecto → marcar «Mostrar el archivo de manifiesto appsscript.json».
3. Pegar `appsscript.json` y `CONTACTOS-GOOGLE.gs` (reemplazando `Código.gs`). Guardar.
4. Ejecutar `vistaPrevia` → aceptar permisos → revisar el registro (no cambia nada).
5. Ejecutar `sincronizarContactos` y luego `activarHorarioDiario`.
6. En **SGBD-Begins** → Activadores (⏰) → borrar el activador de `syncContacts` (si no, el viejo vuelve a poner los nombres antiguos).

# Contactos de Google desde el Panel

Script de Apps Script que mantiene los contactos de Google de **info@contaxbolivia.com** al día con la Base de Datos del Panel (`crm-contax/bdclientes`). Reemplaza a «Sincronizar Contactos» del proyecto viejo **SGBD-Begins**, que leía la hoja `ContactosImportar` de «02 Base de Datos GENERAL - CONTAX».

- Nombre del contacto: `ESTADO/RUBRO- NOMBRE` (igual que antes). El RUBRO sale de «Brinda Servicios A».
- ESTADO (`usarEstado: true`, elegido el 30/11/2026): sale de «Estado Usuario» → ACTIVO `C`, CLIENTE INACTIVO `E/C`, INACTIVO SOLICITADO `C/I/S`, LISTA NEGRA `L/N`, SUSCRIPCIÓN FACTURACIÓN `S/F`, otro `0`. En el sistema viejo la fórmula miraba la columna del costo y siempre salía `0`, así que la primera sincronización renombra casi todos los contactos (Google tarda ~2 s por contacto: ~100 por tanda; sigue sola cada 2 min hasta terminar, unas 2 a 3 horas la primera vez).
- Repartidores Yango: sigue leyendo `RIDERSActivosMTG` y `RIDERSActivosMTGCbba` (R:S) → `N/C/Y - Nombre` (si el repartidor ya es cliente CONTAX, queda con su nombre de cliente). Si dos clientes comparten celular, gana el de mejor estado (C > S/F > C/I/S > E/C > L/N). Solo se usan celulares bolivianos válidos (8 dígitos que empiezan con 6 o 7).
- Crea los que faltan y corrige el nombre si cambió, en TODOS los contactos que tengan ese número (hay números guardados hasta 8 veces por el sistema viejo); nunca borra. Si Google frena por límite de consultas, reintenta solo a los 15 min. Corre a diario a las 2 AM; si se acaba el tiempo, sigue a los 2 minutos.

## Instalación (una sola vez, con la cuenta info@contaxbolivia.com)
1. script.google.com → **Nuevo proyecto** → nombre «CONTACTOS NUMMEROS».
2. ⚙️ Configuración del proyecto → marcar «Mostrar el archivo de manifiesto appsscript.json».
3. Pegar `appsscript.json` y `CONTACTOS-GOOGLE.gs` (reemplazando `Código.gs`). Guardar.
4. Ejecutar `vistaPrevia` → aceptar permisos → revisar el registro (no cambia nada).
5. Ejecutar `sincronizarContactos` y luego `activarHorarioDiario`.
6. En **SGBD-Begins** → Activadores (⏰) → borrar el activador de `syncContacts` (si no, el viejo vuelve a poner los nombres antiguos).

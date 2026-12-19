# Contactos de Google desde el Panel

Script de Apps Script (proyecto **CONTACTOS NUMMEROS**, cuenta **info@contaxbolivia.com**) que mantiene los contactos de Google al día. Reemplaza a «Sincronizar Contactos» del proyecto viejo **SGBD-Begins** (su activador se borró).

## De dónde saca los datos
- **Clientes:** Base de Datos del Panel (`crm-contax/bdclientes`). Los riders del Panel también están ahí (todos tienen ficha).
- **Repartidores Yango que no son clientes:** BDYango («BOL Registro Activación» de Yango, hojas SCZ, CBBA y LPZ), la misma hoja que lee CONTROL; solo las filas «Activado» (un «Desactivado»/«Limitado» posterior lo saca). Ya **no** se usa la hoja vieja `RIDERSActivosMTG` (desde el 18/12/2026).

## Nombre del contacto: `ESTADO/RUBRO- NOMBRE`
- ESTADO (de «Estado Usuario» + «Tipo de Suscriptor»): ACTIVO de declaración `C`, ACTIVO de facturación `F`, CLIENTE INACTIVO `E/C`, INACTIVO SOLICITADO `C/I/S`, LISTA NEGRA `L/N`, otro `0`.
- RUBRO («Brinda Servicios A»): Yango `Y` (también MTG / Milthagor / «Partner Yango»), PedidosYa `P`, solo Tada `Tada`, varias plataformas en orden `Y/P/T`; OTROS `GRAL.`; cualquier otro rubro va con su texto (ej. `E/C/ALQUILER-`). Sin rubro: `C- NOMBRE`.
- Ejemplos: `C/Y- JUAN PEREZ`, `F/Y- ANA ROCA`, `C/Y/P/T- …`, `E/C/Tada- …`.
- Repartidor que no es cliente: `N/C/Y - Nombre`. Si es cliente, queda con su nombre de cliente.
- Si dos clientes comparten celular, gana el de mejor estado (C > F > C/I/S > E/C > L/N). Solo celulares bolivianos válidos (8 dígitos que empiezan con 6 o 7). Espacios repetidos en el nombre se dejan en uno.
- Crea los que faltan y corrige el nombre en TODOS los contactos con ese número; nunca borra.

## Horarios (hora de Bolivia) y lecturas de Firebase
- **2 AM:** revisión completa (`sincronizarContactos`): lee toda la BD (~1.200 lecturas) y guarda una copia en las Propiedades del script (`copia_0…`, `copia_n`, `copia_desde`).
- **9, 12, 15, 18 y 21 h:** revisión rápida (`revisarCambios`): copia guardada + solo los clientes con `_upd` nuevo (como hace el Panel) → 1 lectura si nada cambió. Así llegan altas, bajas, pagos de la pasarela y la baja del día 1.
- Si se acaba el tiempo (4,5 min), sigue sola a los 2 min con la copia (sin volver a leer toda la BD). Si Google frena por límite de consultas, reintenta a los 15 min.
- `activarHorarios()` crea los 6 activadores; `desactivarHorarioDiario()` los borra todos.

## Incidente 01–18/12/2026
La versión anterior volvía a leer toda la BD en cada vuelta de 2 minutos y nunca terminaba (cada vuelta volvía a encontrar ~1.000 nombres por corregir; con la versión nueva y BDYango la primera revisión dio 136 por crear y 163 por corregir), así que corrió ~200 veces al día: `crm-contax` pasó de ~20 mil a 200–450 mil lecturas diarias (está en plan Blaze: diciembre iba en USD 1,94). Se apagó y se reemplazó el 18/12/2026; copia de la versión anterior: `respaldo-CONTACTOS-GOOGLE-2026-12-18.gs`.

## Instalación (una sola vez, con la cuenta info@contaxbolivia.com)
1. script.google.com → **Nuevo proyecto** → nombre «CONTACTOS NUMMEROS».
2. ⚙️ Configuración del proyecto → marcar «Mostrar el archivo de manifiesto appsscript.json».
3. Pegar `appsscript.json` y `CONTACTOS-GOOGLE.gs` (reemplazando `Código.gs`). Guardar.
4. Ejecutar `vistaPrevia` → aceptar permisos → revisar el registro (no cambia nada).
5. Ejecutar `sincronizarContactos` y luego `activarHorarios`.

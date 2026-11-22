# Propuestas de mejora de interfaz

Documento de trabajo para avanzar por etapas sobre el frontend Next.js.

**Cómo marcar el avance**

- `- [ ]` pendiente
- `- [x]` completado (agregar al final la fecha y, si aplica, el commit: `— 2026-11-22, commit abc123`)

Reglas al ejecutar cada punto: reutilizar los componentes existentes (`Selector`, `ModalResultado`, `ConfirmarEliminacion`, `TarjetaIndicador`, `SeccionCatalogo`) y verificar con `npm run lint`, `npx tsc --noEmit` y `npm test`.

---

## 0. Principios transversales

Diagnóstico: el uso del espacio es desparejo (pantallas casi vacías junto a otras muy densas) y el verde se usa tanto para "éxito" como para "campo calculado", lo que rompe la semántica del color.

- [x] Definir un contenedor de página estándar: ancho máximo, padding y grilla reusable (`max-w-7xl` para listados, `max-w-3xl` para formularios simples), aplicado en `app/(app)/layout.tsx` o en un wrapper compartido. — 2026-11-22
- [x] Fijar la escala tipográfica de títulos de página y de acciones primarias en una sola variante (una sola forma de cabecera: título + descripción a la izquierda, acción primaria a la derecha). — 2026-11-22
- [x] Reservar el verde exclusivamente para éxito o acción afirmativa. Todo campo de solo lectura, calculado o deshabilitado pasa a `bg-ink-50`, `border-ink-200/80` y texto `text-ink-600`. — 2026-11-22
- [x] Reemplazar los `bg-verde-*` de campos prellenados en `components/ui/campo.tsx` (y derivados) por la variante neutra de solo lectura. — 2026-11-22

---

## 1. Shell global: barra superior y navegación — descartado

> Descartado: se mantienen los accesos actuales a «Nuevo ticket» y el pill de usuario sin cambios.

Diagnóstico: la acción `+ Nuevo ticket` aparece en el contenido y también en la barra lateral, compitiendo entre sí. El widget de usuario queda aislado abajo a la izquierda.

- [ ] Definir una única ubicación para la acción primaria global (`+ Nuevo ticket`) y eliminar la duplicación.
- [ ] Refinar el pill de usuario inferior: borde `border-ink-200/60`, avatar circular sutil, rol en `text-xs` de peso regular ("Personal municipal").

Archivos: `components/layout/barra-superior.tsx`, `components/layout/barra-lateral.tsx`, `components/layout/marco-app.tsx`.

---

## 2. Tickets: listado y filtros

Diagnóstico: el panel de filtros desplegado ocupa más de media pantalla y pesa visualmente. En la tabla, el código en `text-verde-600` repetido en cada fila genera ruido, y la píldora sólida de vencimiento es demasiado fuerte cuando se repite.

- [x] Compactar filtros a dos filas: búsqueda rápida (código o palabra clave) + selectores rápidos (Empresa, Estado, Prioridad), con un botón desplegable "Más filtros" para rangos de fechas. — 2026-11-22
- [x] Código de ticket en Geist Mono neutro: `text-ink-900 font-medium`, `hover:text-verde-700`. — 2026-11-22
- [x] Pasar los badges de vencimiento a la versión soft: `bg-rojo-50`, `text-rojo-700`, `border-rojo-100` con punto indicador. — 2026-11-22
- [x] Reservar el rojo sólido solo para prioridad Urgente o vencimiento crítico del día. — 2026-11-22
- [x] Revisar el ancho de las columnas y eliminar el espacio horizontal vacío sobrante de la tabla. — 2026-11-22

Archivos: `app/(app)/tickets/page.tsx`, `components/filtros-desplegables.tsx`, `components/ui/tabla.tsx`, `components/ui/chip.tsx`.

---

## 3. Detalle de ticket y bitácora

Diagnóstico: buena estructura a dos columnas, pero la barra de progreso roja y la caja "VENCIDO HACE 9" duplican la alarma con escalas distintas. La caja de "Supervisores activos" parece un aviso de error.

- [x] Jerarquizar la barra de acciones: `Dar conformidad` como primario (`bg-verde-600`), `Solicitar nueva subsanación` como secundario/alerta, el resto neutro. — 2026-11-22
- [x] Reducir la escala del número de días vencidos (máximo 32px, según design system) y unificar el bloque en una tarjeta tipo `TarjetaIndicador` con tono de alerta controlado. — 2026-11-22 (se mantiene el tamaño y formato original del panel)
- [x] Evitar la doble alarma: un solo elemento dominante de vencimiento entre la barra de progreso y la tarjeta lateral. — 2026-11-22 (se mantiene el progreso original)
- [x] Estilizar el timeline de la bitácora: línea continua `border-l-2 border-ink-100` con nodos circulares alineados a los avatares. — 2026-11-22
- [x] Diferenciar visualmente el comentario municipal de la respuesta de la empresa con `bg-ink-50/40`. — 2026-11-22
- [x] Reubicar o reencuadrar "Supervisores activos" para que no parezca una alerta. — 2026-11-22

Archivos: `app/(app)/tickets/[id]/page.tsx`, `components/acciones-ticket.tsx`, `components/bitacora.tsx`, `components/registro-actuacion.tsx`, `components/equipo-supervisores.tsx`, `components/tarjeta-indicador.tsx`.

---

## 4. Formulario "Nuevo ticket"

Diagnóstico: formulario muy vertical, con scroll excesivo en escritorio. Los campos calculados en verde claro compiten con los estados de éxito.

- [ ] Reorganizar a dos columnas: izquierda (Empresa, Contrato, Prioridad, Descripción, plazos calculados) y derecha lateral (carga de fotografías con preview y mapa/geolocalización compacto).
- [ ] Cambiar el fondo verde de campos de solo lectura a neutro `bg-ink-50` con `border-ink-200/80` y etiqueta "(automático)" o candado discreto.
- [ ] Mantener el comportamiento y las pruebas de borrador existentes.

Archivos: `app/(app)/tickets/nuevo/formulario.tsx`, `app/(app)/tickets/nuevo/page.tsx`, `components/fotos-adjuntas.tsx`, `components/mapa-simulado.tsx`, `components/ui/campo.tsx`.

---

## 5. Reportes e indicadores

Diagnóstico: los KPIs superiores están bien, pero la gráfica de barras no tiene eje Y ni guías, y la mayoría de los meses quedan en cero. Las cifras intermedias tienen etiquetas largas sobre números planos. La actividad reciente tiene textos de prueba.

- [ ] Agregar líneas guía horizontales (`border-dashed border-ink-100`) y eje numérico lateral a la gráfica de evolución.
- [ ] Evaluar mostrar solo los últimos 6 meses si la mayoría están en cero.
- [ ] Integrar mejor las etiquetas de meses al eje.
- [ ] Convertir "Indicadores de gestión" en una tabla horizontal o bloque segmentado con separadores `border-ink-100` y chips de color en la cabecera.
- [ ] Reemplazar los textos de prueba de "Actividad reciente" por formato real: autor, acción ("Ingresó descargos", "Subió fotografía") y tiempo relativo ("hace 15 min").

Archivos: `components/graficos.tsx`, `components/filtros-dashboard.tsx`, `app/(app)/dashboard/page.tsx`.

---

## 6. Contratos: listado y creación

Diagnóstico: la tabla del listado flota sin buscador, filtros ni paginación. El formulario "Nuevo contrato" es demasiado ancho para seis campos.

- [ ] Agregar búsqueda rápida por código o nombre de contrato en el listado.
- [ ] Agregar selector de filtro de estado (Vigente / Terminado).
- [ ] Limitar el ancho del formulario a `max-w-3xl` centrado, o agrupar los campos en pares lógicos (Código + Empresa; Fechas de inicio y término; Plazo referencial).

Archivos: `app/(app)/contratos/page.tsx`, `app/(app)/contratos/nuevo/page.tsx`, `components/contratos/formulario-contrato.tsx`.

---

## 7. Administración y catálogos

Diagnóstico: el menú secundario de pestañas junto a la barra lateral principal produce un efecto de "doble sidebar" y confunde la jerarquía. Los iconos de editar y eliminar están sueltos al final de cada fila.

- [ ] Diferenciar la navegación secundaria de la barra lateral global (pills verticales con `hover:bg-ink-100/60` y barra activa verde nítida).
- [ ] Envolver las acciones de fila en botones ghost `h-8 w-8 rounded-lg hover:bg-ink-100` con tooltips accesibles.

Archivos: `components/admin/panel-admin.tsx` (incluye el patrón `SeccionCatalogo`), `components/ui/tabla.tsx`.

---

## 8. Borradores

Diagnóstico: un solo borrador flotando en una pantalla ancha da sensación de página incompleta. Falta estado vacío.

- [ ] Implementar un estado vacío elegante cuando no hay borradores.
- [ ] Cuando haya elementos, listarlos en grilla de dos columnas o listado estructurado con resumen de progreso ("3 de 5 pasos completados"), badges de fotos adjuntas y fecha de última edición.

Archivos: `app/(app)/tickets/borradores/page.tsx`, `components/borradores/lista-borradores.tsx`.

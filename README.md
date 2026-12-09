# Frontend - Plataforma de Fiscalización de Contratos
## Ilustre Municipalidad de Nacimiento

Plataforma web para la gestión de tickets de fiscalización de contratos municipales. Reemplaza el funcionamiento basado en planillas de Google Sheets por un sistema moderno de tickets que permite crear, asignar, comunicar, responder, controlar y cerrar observaciones que deben ser subsanadas por empresas contratistas.

El ticket es la unidad central de gestión: cada observación permanece abierta durante todo su ciclo y la respuesta de la empresa no implica por sí sola la subsanación. El cierre es una actuación expresa de un usuario municipal autorizado.

---

## Stack Tecnológico

- **Framework:** [Next.js 16](https://nextjs.org) (App Router, Turbopack, React 19)
- **Lenguaje:** TypeScript
- **Estilos:** Tailwind CSS 4
- **Mapas:** [MapLibre GL JS](https://maplibre.org/) con el estilo público de [OpenFreeMap](https://openfreemap.org/)
- **Geocodificación:** [Photon](https://photon.komoot.io/) a través de `app/api/geocodificacion/`
- **Autenticación:** Django REST Framework + JWT vía cookies HttpOnly seguras y rotación automática de tokens

Los mapas y la búsqueda de direcciones usan servicios públicos sin clave de API. No se
requiere configuración de Google Maps. Las variables `PHOTON_SEARCH_URL` y
`PHOTON_REVERSE_URL` solo son necesarias para apuntar a otra instancia de Photon.

---

## Conexión con el Backend (Django)

Este proyecto se conecta a la API de Django a través de la variable `BACKEND_URL`:

- **Si ejecutas el Frontend en Docker:** Se conecta por la red interna compartida `red-muni` a `http://muni-backend:8000`.
- **Si ejecutas el Frontend localmente con `npm run dev`:** Se conecta al puerto publicado en tu máquina: `http://127.0.0.1:8000`.

---

## Inicio del Proyecto

Ambas opciones requieren el backend Django en ejecución. Este repositorio lo espera como
proyecto hermano en `../backendGestionTicketsNacimiento`; si lo clonas en otra ruta, ajusta
los comandos. El backend necesita su propio `.env` (ver su README) y, para tener datos y
cuentas de prueba, ejecutar `docker compose exec web python manage.py poblar_datos_iniciales`.

### Opción 1: Con Docker Compose (Recomendada)

1. **Asegúrate de que el Backend esté corriendo:**
   ```bash
   cd ../backendGestionTicketsNacimiento
   docker compose up -d
   ```
   *(Esto levantará la API de Django y creará la red `red-muni`, que el frontend usa como red externa).*

2. **Configurar variables de entorno del Frontend:**
   ```bash
   cp .env.example .env
   ```
   *(Por defecto ya incluye `BACKEND_URL=http://muni-backend:8000`).*

3. **Construir y levantar el Frontend:**
   ```bash
   docker compose up -d --build
   ```

4. **Acceder en el navegador:**
   Abre [http://localhost:3000](http://localhost:3000)

---

### Opción 2: Desarrollo Local (`npm run dev`)

1. **Configurar `.env`:**
   ```bash
   cp .env.example .env
   ```
   En `.env`, comenta `BACKEND_URL=http://muni-backend:8000` y descomenta:
   ```env
   BACKEND_URL=http://127.0.0.1:8000
   ```

2. **Instalar dependencias:**
   ```bash
   npm ci
   ```
   *(Usa `package-lock.json` para instalar las versiones exactas. Con `npm install` se actualiza el lockfile).*

3. **Iniciar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000).

---

## Cuentas de Acceso de Prueba

El panel **Admin → Usuarios internos** permite asignar un área municipal a cada
director o usuario municipal. El área es opcional para administradores y no se solicita a
supervisores de empresa. Las cuentas existentes sin área activa aparecen como
pendientes para que el administrador complete su asignación.

Este formulario requiere la migración `usuarios.0002_usuario_area` del backend.
La fase 2 aplica el alcance por área y empresa en el backend. El formulario fija el
área del funcionario; el administrador puede seleccionarla. Una cuenta sin área
activa no puede crear tickets. La participación en la bitácora utiliza el permiso
devuelto por el backend y muestra al supervisor que interviene, aunque sea distinto
del contacto asignado al ticket.

Las fotos y adjuntos de `/media/` pasan por una ruta autenticada del frontend, que
también admite las firmas temporales de las consultas públicas autorizadas.
Para actualizar esta fase deben reconstruirse backend y frontend; no requiere
migraciones nuevas respecto de la fase 1.

En la fase 3, los botones de conformidad, cierre, nueva subsanación y reapertura
utilizan `acciones_permitidas` del backend. Compartir el área o tener acceso a la
bitácora no habilita por sí solo todas esas acciones. La reapertura mantiene su
facultad específica y requiere una nueva conformidad antes del siguiente cierre.

Las fases 4–6 incorporan **Prorrogar contrato** en el contrato seleccionado. El
formulario envía solo la nueva fecha de término y muestra los rechazos por
solapamiento. Un contrato pendiente de inicio también bloquea el registro del
siguiente. El plazo del contrato se muestra como referencial: los tickets calculan
su vencimiento desde la prioridad. La migración de metadatos
`contratos.0004_alter_contrato_dias_respuesta_ticket` acompaña estos cambios.

Estas cuentas las crea el comando `poblar_datos_iniciales` del backend si no existen.
Si ya existen, conserva sus contraseñas actuales.

| Rol | Correo | Contraseña | Perfil / Vista |
| :--- | :--- | :--- | :--- |
| **Administrador Municipal** | `admin@nacimiento.cl` | `admin1234` | Acceso total, indicadores, cierre/reapertura y módulo Admin |
| **Director Municipal** | `director.obras@nacimiento.cl` | `director1234` | Visar conformidad técnica, cierre y generación de enlaces |
| **Usuario municipal** | `carolina.vega@nacimiento.cl` | `carolina1234` | Creación de tickets en terreno y visación |
| **Supervisor Contratista** | `losandes@nacimiento.cl` | `demo1234` | Constructora Los Andes: responder observaciones de su empresa |

---

## Estructura del Proyecto

```
proxy.ts              Protección de rutas internas y renovación silenciosa de JWT
app/
  (app)/              Área interna autenticada (dashboard, tickets, contratos, admin)
  (auth)/             Autenticación (login contra Django API)
  (publica)/          Consulta externa de tickets vía token de un solo uso
  api/                Proxies autenticados hacia el backend (tickets, borradores, admin)
components/
  auth/               Formulario de login
  badges/             Etiquetas de estado, prioridad y vencimiento
  layout/             Barra lateral, barra superior, usuario y navegación
  mapa-tickets/       Mapa interactivo de tickets sobre MapLibre y OpenFreeMap
  ui/                 Componentes de interfaz (botones, tarjetas, tablas, chips)
lib/
  backend-servidor.ts Llamadas autenticadas al backend con refresh automático de token
  sesion.ts           Manejo de cookies de sesión HttpOnly y tipos de usuario
  acciones.ts         Server Actions (login / logout)
  geocodificacion.ts  Mapeo de resultados de Photon para direcciones y sectores
  mapa-tickets.ts     Filtros y tipos del mapa de tickets
  ubicacion.ts        Parseo y formato de coordenadas
  nuevo-ticket.ts     Validación, plazos y subida de fotos/adjuntos
```

---

## Scripts Disponibles

```bash
npm run dev      # Servidor de desarrollo con Turbopack
npm run build    # Compilación de producción
npm run start    # Servidor de producción
npm run lint     # Validación de código con ESLint
npm test         # Pruebas con Vitest
```

## Supervisores automáticos por empresa

Los formularios de contratos y tickets muestran todos los supervisores activos de
la empresa, sin asignación individual. Si no hay ninguno, se muestra una alerta:
el contrato y el borrador pueden guardarse, pero la emisión del ticket se bloquea.
El backend vuelve a comprobar la disponibilidad al emitir.

El detalle y los reportes distinguen el equipo actual de quienes respondieron en la
bitácora. El filtro **Supervisor que respondió** usa autores reales y permite consultar
respuestas históricas de cuentas desactivadas. Las notificaciones toman el equipo
actual y evitan duplicar correos con los destinatarios generales.

Esta actualización requiere reconstruir ambos servicios y aplicar las migraciones
`contratos.0005_remove_contrato_supervisor` y `tickets.0005_alter_ticketactuacion_usuario`
(además de `tickets.0004_alter_ticket_supervisor` de la primera fase). El backend las
aplica automáticamente al arrancar. Los identificadores de autores y las referencias
históricas de los tickets se conservan.

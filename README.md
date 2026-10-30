# Stack Docker unificado — Plataforma de Fiscalización Municipal

Orquestación de los tres componentes del sistema en Docker:

| Componente | Repo / imagen | Puerto (host) |
| ---------- | ------------- | ------------- |
| Frontend   | `./proyecto_muni` (Next.js 16) | `3000` |
| Backend    | `./proyecto_muni_backend` (Django 6 + gunicorn) | `8000` |
| Base de datos | `postgres:18` | `5432` |

Este directorio **no** contiene código de aplicación: los dos repos de las apps
deben quedar como subcarpetas hermanas (misma estructura que en desarrollo).

## Estructura esperada

```
proy_titulo/            <- este repo de orquestación
├── docker-compose.yml      (base compartida)
├── docker-compose.dev.yml  (hot reload)
├── docker-compose.prod.yml (imágenes autocontenidas)
├── .env.example
├── proyecto_muni/          (repo frontend, clonado aparte)
└── proyecto_muni_backend/  (repo backend, clonado aparte)
```

## Puesta en marcha (primera vez)

1. Docker Desktop (o Docker Engine) en ejecución.
2. Clonar los dos repos de las apps dentro de esta carpeta.
3. Crear el archivo de configuración local:

```powershell
Copy-Item .env.example .env
# Revisar .env (SECRET_KEY, credenciales de BD, etc.). No se commitea.
```

## Comandos

Requieren siempre los dos archivos `-f` (base + variante):

```powershell
# Desarrollo: bind mounts + hot reload (next dev / runserver)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

# Producción: imágenes autocontenidas (next start / gunicorn + WhiteNoise)
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build

# Datos de demo (usuarios, empresas, contratos y tickets) una vez que el stack está arriba
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend python manage.py seed_usuarios
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend python manage.py seed_contratos
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec backend python manage.py seed_tickets

# Tras cambiar package.json / package-lock.json del frontend: el volumen
# frontend_node_modules conserva lo instalado, así que --build no basta.
docker compose -f docker-compose.yml -f docker-compose.dev.yml rm -sf frontend
docker volume rm muni_frontend_node_modules
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build frontend

# Detener (conserva datos) / detener y borrar datos (destructivo)
docker compose -f docker-compose.yml -f docker-compose.dev.yml down
docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v

# Logs y estado
docker compose -f docker-compose.yml -f docker-compose.dev.yml ps
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f backend
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f scheduler

# Revisar vencimientos ahora (el scheduler también corre al iniciar y cada 24 h)
docker compose -f docker-compose.yml -f docker-compose.dev.yml exec scheduler python manage.py marcar_vencidos
```

Con el stack arriba:

- Frontend: <http://localhost:3000> y (HTTPS para geolocalización)
  <https://localhost:443>
- API / Django admin: <http://localhost:8000/admin/>
- Credenciales de demo (tras `seed_usuarios`): `admin@muni.cl / password123`.

## Decisiones de diseño

- **Red**: el navegador solo habla con el frontend. Todas las llamadas al
  backend se hacen desde el servidor Next (`BACKEND_URL=http://backend:8000`),
  por lo que CORS no interviene dentro de Docker.
- **Base de datos**: el servicio `db` reutiliza el volumen
  `proyecto_muni_backend_pgdata` creado por el `docker-compose.yml` del repo
  backend, para no duplicar datos. En máquinas nuevas se crea vacío y se rellena
  con `migrate` (automático) + `seed_usuarios`, `seed_contratos` y
  `seed_tickets` (manuales, en ese orden).
- **Media**: las fotografías se comparten con el host vía bind mount de
  `./proyecto_muni_backend/media` (mismo directorio que usa el flujo local).
- **Variante prod**: pragmática de propósito — `DEBUG=True` permite servir
  `/media/` sin infra extra (WhiteNoise resuelve el `/static/` del admin).
  No es un despliegue endurecido; para exposición pública real faltan HTTPS,
  secretos, `DEBUG=False` y servir media desde un proxy.
- **Dependencias del frontend**: `node_modules` vive en el volumen
  `muni_frontend_node_modules`, poblado al construir la imagen. Si cambia
  `package.json`, `up --build` no lo actualiza (el volumen ya tiene contenido y
  tapa el de la imagen): hay que borrar el volumen y recrear el servicio (ver
  Comandos).
- **Un stack a la vez**: el contenedor `muni_postgres` es el mismo que el del
  repo backend. No mantener ambos Compose corriendo en paralelo.
- **Vencimientos**: el servicio `scheduler` ejecuta `marcar_vencidos` al
  iniciar y cada 24 horas, después de esperar las migraciones. Si el comando
  falla, el contenedor termina y Docker lo reinicia; el error queda en
  `logs scheduler`.

## Probar en otra máquina

1. Instalar Docker.
2. Clonar este repo y, dentro, los repos `proyecto_muni` y
   `proyecto_muni_backend` en la misma estructura.
3. `Copy-Item .env.example .env` (o copiar el `.env` existente con valores
   propios).
4. `docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build`.
5. Opcional: `exec backend python manage.py seed_usuarios`, luego
   `seed_contratos` y `seed_tickets`.

## HTTPS local (para geolocalización desde el teléfono)

Los navegadores exigen HTTPS para pedir la ubicación del dispositivo. El stack
levanta un proxy con certificado de una CA local creada con
[mkcert](https://github.com/FiloSottile/mkcert) (servicio `caddy`, puerto 443).

Secreto: todo el contenido de `./https/` (claves privadas incluidas) no se
commitea (ver `.gitignore`).

**Regenerar el certificado** (necesario si cambia la IP del PC):

```powershell
winget install -e --id FiloSottile.mkcert
mkcert -install
mkcert -cert-file https\cert.pem -key-file https\key.pem <IP-del-PC> localhost 127.0.0.1
Copy-Item (Join-Path (mkcert -CAROOT) "rootCA.pem") https\rootCA.pem -Force
```

**Confiar la CA en el teléfono** (una vez por dispositivo):

- **Android**: enviar `https/rootCA.pem` (correo/USB), luego Ajustes → Seguridad →
  Instalar certificado → Certificado CA, y probar en Chrome abriendo
  `https://<IP-del-PC>`.
- **iPhone/iPad**: enviar `rootCA.pem` (AirDrop/correo), Ajustes → General →
  VPN y administración de dispositivos → instalar el perfil, y activarlo en
  Ajustes → General → Información → Configuración de confianza de certificados.

Reiniciar el proxy tras regenerar el certificado:

```powershell
docker compose -f docker-compose.yml -f docker-compose.dev.yml restart caddy
```

## Limitaciones conocidas

- **Hot reload en Windows**: Docker Desktop puede retrasar o no propagar los
  eventos de archivos del bind mount (advertencia oficial en la guía
  *Local development* de Next.js). Si el Fast Refresh va lento, alternativa:
  dejar `db`+`backend` en Docker (variante prod) y correr el frontend en el
  host con `npm run dev` (apuntando a `BACKEND_URL=http://127.0.0.1:8000`).
  También ayuda activar *synchronized file sharing* en Docker Desktop.
- Los contenedores corren como `root` dentro de la imagen (simplifica permisos
  del bind mount de media; es suficiente para uso local/demo).
- `Docker Desktop -> Settings -> Resources -> File sharing` debe tener acceso
  a la unidad donde vive este proyecto (por defecto ya lo tiene en Windows).

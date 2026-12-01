# ECG Manager (Gestor de Electrocardiogramas)

Aplicación web y servidor FTP para **recibir, indexar y revisar reportes PDF de electrocardiogramas (ECG) y MAPA** (Monitoreo Ambulatorio de Presión Arterial). Los equipos médicos envían los PDF por FTP. El sistema los ordena en carpetas por paciente, extrae los metadatos del nombre del archivo y los muestra en un panel web para revisarlos, buscarlos, descargarlos o eliminarlos.

> Este repositorio no contiene datos de pacientes. Los nombres e IDs que aparecen en el código y en las pruebas son sintéticos.

## Funcionalidades

- **Servidor FTP integrado** (`ftp-srv`) para recibir los PDF directamente desde los electrocardiógrafos.
- **Indexación automática**: extrae del nombre del archivo el ID del paciente o, en los reportes MAPA, su nombre, y guarda cada PDF en la carpeta que le corresponde.
- **Panel web** en Vue 3: listado de archivos revisados y no revisados, búsqueda, filtros por carpeta y fecha, vista previa del PDF, descarga, cambio de nombre, eliminación individual o masiva y estadísticas.
- **Carga manual** de PDF desde el navegador, con barra de progreso.
- **Bitácora de auditoría** de inicios de sesión, cargas por FTP y web, y cambios de configuración.
- **Autenticación centralizada** con [Server Manager](https://github.com/EJW1001001/ServerManager) o con usuarios locales.

## Arquitectura

```
 Electrocardiógrafo ──FTP──▶ ┌───────────────────────────┐
                             │ server.js (Express)        │
 Navegador (Vue SPA) ─HTTP─▶ │  /api/*  routes/           │──▶ SQLite (db/ekg.db)
        ▲                    │  services/ ftp, scanner,   │──▶ STORAGE_DIR/<carpeta>/<archivo>.pdf
        └── dist/ (estático) │            auth, metadata  │
                             └─────────────┬─────────────┘
                                           │ POST /api/auth/verify (opcional)
                                           ▼
                                     Server Manager
```

- **Backend** (`server.js`, `routes/`, `services/`, `db/`): API REST con Express, servidor FTP y la base SQLite (better-sqlite3).
- **Frontend** (`src/`): SPA en Vue 3, Vite y Tailwind. Se compila a `dist/` y Express la sirve desde el mismo origen.
- **Autenticación**: el login valida las credenciales con el proveedor configurado y devuelve un **token de sesión firmado (HMAC) con expiración**. La contraseña no se guarda en el navegador.

## Stack

- **Backend:** Node.js 20+, Express 4, better-sqlite3, ftp-srv, multer, helmet, morgan
- **Frontend:** Vue 3 (Composition API), Vue Router, Vite 5, Tailwind CSS 3
- **Pruebas:** `node:test` (sin dependencias extra)
- **Despliegue:** Docker / Docker Compose o systemd (`scripts/setup.sh`)

## Estructura del proyecto

```
.
├── server.js                 # Punto de entrada: Express, login, middlewares, FTP
├── config.js                 # Configuración desde variables de entorno
├── db/
│   ├── database.js           # Consultas SQLite
│   └── schema.sql            # Esquema (sin datos ni usuarios por defecto)
├── routes/                   # API REST: files, search, stats, logs, config
├── services/
│   ├── auth.js               # Verificación de credenciales y tokens de sesión
│   ├── paths.js              # Nombres de archivo seguros y control de rutas
│   ├── ftp-server.js         # Servidor FTP
│   ├── file-scanner.js       # Indexación del directorio de almacenamiento al iniciar
│   └── metadata-extractor.js # Metadatos a partir del nombre del archivo
├── middleware/error-handler.js
├── src/                      # Frontend Vue (componentes, composables, router)
├── scripts/
│   ├── setup.sh              # Instalación en Linux con systemd
│   ├── ekg-manager.service
│   ├── seed.js               # Indexa archivos existentes
│   └── create-user.js        # Crea un usuario local (AUTH_PROVIDER=local)
├── test/                     # Pruebas de API y del extractor de metadatos
├── Dockerfile
└── docker-compose.yml
```

## Convención de nombres de archivo

| Tipo | Ejemplo (sintético) | Resultado |
|---|---|---|
| ECG | `X000000000N0001_20260101080000.pdf` | `patient_id = X000000000N0001`, carpeta `X000000000N0001` |
| MAPA | `PEREZ_MORA_ANA_MAPA_EQUIPO_01_01_2026.pdf` | `patient_name = PEREZ MORA ANA`, carpeta `mapa` |

Si los equipos exportan los reportes MAPA con otra etiqueta, se puede cambiar con `MAPA_TAG` (etiqueta en el nombre, sin el `_`) y `MAPA_FOLDER` (carpeta donde se agrupan).

## Configuración

Copia `.env.example` a `.env`. Las variables principales son:

| Variable | Descripción | Default |
|---|---|---|
| `PORT` | Puerto HTTP | `4000` |
| `SESSION_SECRET` | Secreto para firmar los tokens de sesión (mínimo 32 caracteres) | aleatorio, y las sesiones se pierden al reiniciar |
| `SESSION_TTL_HOURS` | Duración de la sesión | `8` |
| `AUTH_PROVIDER` | `server-manager` o `local` | `server-manager` |
| `SERVER_MANAGER_URL` | URL de Server Manager | `http://localhost:8082` |
| `SERVER_MANAGER_TOKEN` | Valor del header `X-Service-Token` (debe coincidir con `SERVICE_VERIFY_TOKEN` de Server Manager) | vacío |
| `STORAGE_DIR` | Carpeta donde se guardan los PDF | `./storage/inbox` |
| `DB_PATH` | Archivo SQLite | `./db/ekg.db` |
| `FTP_ENABLED`, `FTP_PORT` | Servidor FTP | `true`, `2121` |
| `FTP_PASV_URL`, `FTP_PASV_MIN`, `FTP_PASV_MAX` | Modo pasivo FTP | IP local, `30000`–`30100` |
| `MAPA_TAG`, `MAPA_FOLDER` | Etiqueta que identifica un reporte MAPA en el nombre del archivo y carpeta donde se guardan | `MAPA`, `mapa` |
| `MAX_UPLOAD_MB` | Tamaño máximo por PDF subido por web | `50` |
| `CORS_ORIGINS` | Orígenes permitidos para CORS, separados por coma | vacío (solo el mismo origen) |
| `TRUST_PROXY` | Valor de `trust proxy` de Express si hay un proxy inverso delante | vacío |

## Cómo ejecutarlo

### Desarrollo local (sin Server Manager)

```bash
npm install
cp .env.example .env
# en .env: AUTH_PROVIDER=local, SESSION_SECRET=<valor largo>, FTP_PASV_URL=127.0.0.1
npm run create-user -- demo          # pide la contraseña
npm run build                        # compila el frontend a dist/
npm start                            # http://localhost:4000  (FTP en el puerto 2121)
```

Para trabajar en el frontend con recarga en caliente: `npm run dev`. Esto levanta Express y Vite en `http://localhost:5173`, con proxy de `/api` hacia el puerto 4000.

> better-sqlite3 9.x no publica binarios precompilados para Node 22. Si `npm install` intenta compilarlo y falla al descargar los headers de Node, usa Node 20 o ejecuta `npm_config_nodedir=<ruta de instalación de node> npm install`.

### Docker

```bash
cp .env.example .env                 # define SESSION_SECRET, SERVER_MANAGER_URL, FTP_PASV_URL
docker compose up -d --build
```

Expone HTTP en el puerto 4000, FTP en el 2121 y los puertos pasivos 30000–30100. La base de datos, los PDF y los logs quedan en `./db`, `./storage` y `./logs`, que están excluidos de git.

### Servidor Linux con systemd

```bash
sudo bash scripts/setup.sh
```

Crea el usuario `ekg_user`, instala dependencias, compila el cliente, indexa los archivos existentes y registra el servicio `ekg-manager`.

## Pruebas

```bash
npm test
```

Las pruebas levantan la API con una base y una carpeta temporales (`AUTH_PROVIDER=local`, FTP desactivado) y solo usan datos sintéticos. Cubren la autenticación en todas las rutas, la manipulación de tokens, el path traversal al subir y renombrar archivos, el rechazo de archivos que no son PDF, la ocultación de tokens en los logs y el extractor de metadatos.

## Notas de seguridad y privacidad

- Los PDF contienen **datos de salud**. Las bases de datos (`db/*.db`), el almacenamiento, los logs y cualquier `*.pdf` están en `.gitignore` y no deben subirse al repositorio.
- Todas las rutas `/api/*`, excepto `/api/health` y `/api/auth/login`, exigen un token de sesión válido, incluida la carga de archivos.
- Los nombres de archivo recibidos por web o FTP se normalizan, y toda ruta se verifica para que quede dentro de `STORAGE_DIR`.
- El token puede ir en `?token=` solo en peticiones GET, para abrir el PDF en un `<iframe>` o en un enlace de descarga. En el access log aparece como `[REDACTED]`.
- FTP transmite las credenciales sin cifrar. Úsalo solo dentro de la red interna y considera FTPS si los equipos lo soportan.
- Con `AUTH_PROVIDER=local`, las contraseñas de la tabla `users` se guardan en texto plano para mantener la compatibilidad con Server Manager, que administra esa tabla. La mejora pendiente es migrarlas a hashes.
- Para producción, coloca el servicio detrás de HTTPS (proxy inverso) y define un `SESSION_SECRET` fijo.

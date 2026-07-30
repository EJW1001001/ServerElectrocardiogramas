# EKG Manager (Gestor de Electrocardiogramas)

Una solución web y servidor FTP integral para la recepción, almacenamiento, indexación y visualización de reportes de electrocardiogramas (EKG) y MAPA (Monitoreo Ambulatorio de Presión Arterial).

---

## 🚀 Características Principales

- **Servidor FTP Integrado:** Recibe archivos directamente de electrocardiógrafos u otros dispositivos médicos en un puerto configurable.
- **Extractor de Metadatos Automatizado:** Extrae el ID del paciente, nombre del paciente y carpeta destino a partir de la nomenclatura de los archivos PDF recibidos.
- **Dashboard Web Moderno:** Desarrollado con Vue 3, Tailwind CSS y Vite para una experiencia de usuario rápida y fluida.
- **Base de Datos SQLite:** Indexación eficiente de archivos con filtrado avanzado por fecha, carpeta, paciente y estado de revisión.
- **Gestión de Archivos:** Permite renombrar, eliminar, descarga directa y visualización integrada en el navegador.
- **Dockerizable:** Incluye `Dockerfile` y `docker-compose.yml` listos para producción.
- **Servicio Systemd:** Scripts de instalación automatizada para servidores Linux.

---

## 📂 Estructura del Proyecto

```text
.
├── config.js               # Configuración global de la aplicación (Express & FTP)
├── server.js               # Punto de entrada de la aplicación Express
├── db/
│   ├── database.js         # Métodos y consultas de SQLite (better-sqlite3)
│   ├── schema.sql          # Esquema de base de datos
│   └── ekg.db              # Base de datos SQLite indexada
├── middleware/
│   └── error-handler.js    # Manejo global de errores HTTP
├── routes/                 # Endpoints de la API REST
│   ├── config.js
│   ├── files.js
│   ├── logs.js
│   ├── search.js
│   └── stats.js
├── services/               # Lógica de negocio y procesos en segundo plano
│   ├── file-scanner.js     # Escaneo recurrente del buzón de entrada
│   ├── ftp-server.js       # Servidor FTP integrado para recepción de archivos
│   └── metadata-extractor.js # Analizador sintáctico de nombres de archivo
├── scripts/                # Scripts de automatización y servicios
│   ├── setup.sh            # Script de instalación automatizada
│   ├── seed.js             # Script de indexación inicial de archivos existentes
│   └── ekg-manager.service # Definición del servicio systemd
├── src/                    # Código fuente del Frontend (Vue 3)
│   ├── App.vue
│   ├── main.js
│   ├── router.js
│   ├── assets/             # Estilos globales y Tailwind CSS
│   ├── components/         # Componentes interactivos de la interfaz web
│   └── composables/        # Composición de lógica reactiva para API
├── public/                 # Directorio de compilación final del Frontend
├── Dockerfile              # Configuración de contenedor de Docker
├── docker-compose.yml      # Orquestación de servicios en Docker
└── package.json            # Scripts de ejecución y dependencias del proyecto
```

---

## 🛠️ Tecnologías Utilizadas

### Backend
- **Node.js** con **Express** para la API.
- **better-sqlite3** para persistencia local de datos veloz.
- **ftp-srv** para el servidor FTP interno.
- **multer** para la subida de archivos vía web.

### Frontend
- **Vue 3** (Composition API) para la reactividad.
- **Vite** para la compilación y optimización.
- **Tailwind CSS** para un diseño moderno y responsive.
- **Vue Router** para navegación interna (SPA).

---

## ⚙️ Configuración (.env)

Crea un archivo `.env` en la raíz del proyecto basándote en `.env.example`:

```env
PORT=3000                 # Puerto del servidor web
FTP_PORT=2121             # Puerto del servidor FTP
FTP_USER=admin            # Usuario del servidor FTP
FTP_PASSWORD=CHANGE_ME     # Contraseña del servidor FTP
STORAGE_DIR=/srv/ekg/inbox # Directorio donde se almacenan los PDFs
DB_PATH=/opt/ekg-manager/db/ekg.db # Ruta del archivo SQLite
NODE_ENV=production
FTP_PASV_URL=192.0.2.10 # Dirección IP pública/local para modo pasivo FTP
FTP_PASV_MIN=30000        # Puerto mínimo para modo pasivo
FTP_PASV_MAX=30100        # Puerto máximo para modo pasivo
```

---

## 📦 Ejecución y Desarrollo

### Prerrequisitos
- Node.js (v20 o superior recomendado)
- npm o yarn

### Instalación de dependencias
```bash
npm install
```

### Ejecución en Modo Desarrollo
Inicia el servidor backend y el servidor de desarrollo Vite concurrentemente:
```bash
npm run dev
```

### Compilar para Producción
Vite compilará los archivos estáticos optimizados directamente en la carpeta `/public`, los cuales serán servidos por la app Express:
```bash
npm run build
```

---

## 🐳 Despliegue con Docker

Para levantar la aplicación de manera aislada utilizando Docker Compose:

```bash
docker-compose up -d --build
```
Esto creará y expondrá el servidor web en el puerto configurado y el rango de puertos para FTP pasivo.

---

## ⚙️ Despliegue en Servidor Linux (Servicio Systemd)

El script `scripts/setup.sh` se encarga de automatizar todo el proceso:
1. Crea un usuario del sistema sin privilegios (`ekg_user`).
2. Concede permisos a Node.js para escuchar en puertos privilegiados (`setcap` para puerto FTP 21).
3. Instala dependencias y compila el cliente.
4. Genera e instala el servicio `ekg-manager.service` en `/etc/systemd/system/`.

Para ejecutarlo como administrador (root):
```bash
sudo bash scripts/setup.sh
```

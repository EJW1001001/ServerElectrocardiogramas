#!/bin/bash
# Exit on any error
set -e

echo "=== Instalando EKG Manager Web ==="

# 1. Update system packages
apt-get update && apt-get upgrade -y
apt-get install -y curl git sqlite3 build-essential libcap2-bin

# 2. Add NodeSource and install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs

# 3. Create unprivileged deployment user
if ! id "ekg_user" &>/dev/null; then
  useradd -m -s /bin/bash ekg_user
  echo "[Setup] Usuario ekg_user creado."
fi

# 4. Provision directories
mkdir -p /opt/ekg-manager
mkdir -p /srv/ekg/inbox

# 5. Copy workspace files to deployment folder (excluding node_modules and .git)
echo "[Setup] Copiando archivos de la aplicación a /opt/ekg-manager..."
rsync -av --exclude='node_modules' --exclude='.git' --exclude='.node-portable' ./ /opt/ekg-manager/

# 6. Apply permissions
chown -R ekg_user:ekg_user /opt/ekg-manager
chown -R ekg_user:ekg_user /srv/ekg/inbox

# 7. Grant Node capability to bind to privileged ports (e.g. FTP port 21) without root
NODE_PATH=$(which node)
setcap 'cap_net_bind_service=+ep' "$NODE_PATH"
echo "[Setup] Permisos setcap concedidos a $NODE_PATH"

# 8. Configure firewall rules
echo "[Setup] Configurando cortafuegos (UFW)..."
if command -v ufw &>/dev/null; then
  ufw allow 21/tcp comment 'EKG FTP Server'
  ufw allow 30000:30100/tcp comment 'EKG FTP Passive ports'
  ufw allow 4000/tcp comment 'EKG Web Manager API'
  ufw allow 80/tcp comment 'HTTP Default'
  ufw allow 443/tcp comment 'HTTPS'
  # Enable firewall silently
  ufw --force enable
fi

# 9. Perform application setup inside /opt/ekg-manager
cd /opt/ekg-manager

# Copy example env as default if .env doesn't exist
if [ ! -f .env ]; then
  cp .env.example .env
  chown ekg_user:ekg_user .env
fi

# Install dependencies and build frontend assets
echo "[Setup] Instalando dependencias npm y compilando aplicación..."
sudo -u ekg_user npm install
sudo -u ekg_user npm run build

# Run seeding to index existing files
echo "[Setup] Ejecutando indexador de archivos preexistentes..."
sudo -u ekg_user node scripts/seed.js

# 10. Install systemd service daemon
echo "[Setup] Registrando servicio systemd..."
cp scripts/ekg-manager.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable ekg-manager
systemctl restart ekg-manager

echo "=== EKG Manager instalado y funcionando correctamente ==="

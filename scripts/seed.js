const { scanInbox } = require('../services/file-scanner');

console.log('=== Iniciar Indexación de Archivos Existentes (Seeding) ===');

try {
  const processed = scanInbox();
  console.log(`=== Indexación finalizada. Total de archivos procesados: ${processed.length} ===`);
  process.exit(0);
} catch (err) {
  console.error('=== Fallo durante la indexación (Seeding error) ===', err);
  process.exit(1);
}

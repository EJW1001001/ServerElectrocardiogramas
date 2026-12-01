const { test } = require('node:test');
const assert = require('node:assert');
const { extractMetadata } = require('../services/metadata-extractor');
const { sanitizeFilename, resolveInside } = require('../services/paths');

// All names below are synthetic.
test('MAPA reports use the patient name and the "mapa" folder', () => {
  const meta = extractMetadata('PEREZ_MORA_ANA_MAPA_EQUIPO_01_01_2026.pdf');
  assert.deepStrictEqual(meta, { patient_name: 'PEREZ MORA ANA', patient_id: null, folder: 'mapa' });
});

test('ECG reports use the ID before the timestamp as folder', () => {
  const meta = extractMetadata('X000000000N0001_20260101080000.pdf');
  assert.deepStrictEqual(meta, { patient_name: null, patient_id: 'X000000000N0001', folder: 'X000000000N0001' });
});

test('folders derived from file names cannot contain path separators', () => {
  assert.strictEqual(extractMetadata('..%2F..%2Fetc.pdf').folder.includes('/'), false);
  assert.strictEqual(extractMetadata('...pdf').folder, 'inbox');
});

test('sanitizeFilename strips directories and rejects unsafe names', () => {
  assert.strictEqual(sanitizeFilename('../../a.pdf'), 'a.pdf');
  assert.strictEqual(sanitizeFilename('..\\..\\a.pdf'), 'a.pdf');
  assert.strictEqual(sanitizeFilename('..'), null);
  assert.strictEqual(sanitizeFilename('a\u0000.pdf'), null);
});

test('resolveInside refuses paths outside the base directory', () => {
  assert.throws(() => resolveInside('/srv/inbox', '../etc/passwd'));
  assert.strictEqual(resolveInside('/srv/inbox', 'a', 'b.pdf'), '/srv/inbox/a/b.pdf');
});

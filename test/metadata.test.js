const { test } = require('node:test');
const assert = require('node:assert');
const { extractMetadata } = require('../services/metadata-extractor');
const { sanitizeFilename, resolveInside } = require('../services/paths');

// All names below are synthetic.
test('MAPA reports use the patient name and the "mapa" folder', () => {
  const meta = extractMetadata('PEREZ_MORA_ANA_MAPA_EQUIPO_01_01_2026.pdf');
  assert.deepStrictEqual(meta, { patient_name: 'PEREZ MORA ANA', patient_id: null, folder: 'mapa' });
});

test('the MAPA tag and folder can be configured for other devices', () => {
  const modPath = require.resolve('../services/metadata-extractor');
  const saved = { tag: process.env.MAPA_TAG, folder: process.env.MAPA_FOLDER };
  process.env.MAPA_TAG = 'abpm';
  process.env.MAPA_FOLDER = 'abpm-reports';
  delete require.cache[modPath];
  try {
    const custom = require(modPath).extractMetadata('DOE_JANE_ABPM_01_01_2026.pdf');
    assert.deepStrictEqual(custom, { patient_name: 'DOE JANE', patient_id: null, folder: 'abpm-reports' });
  } finally {
    for (const [k, v] of [['MAPA_TAG', saved.tag], ['MAPA_FOLDER', saved.folder]]) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
    delete require.cache[modPath];
  }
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

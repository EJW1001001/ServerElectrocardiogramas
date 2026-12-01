/**
 * Creates or updates a user in the local `users` table (AUTH_PROVIDER=local).
 *
 *   npm run create-user -- <username>
 *
 * The password is read from the EKG_NEW_PASSWORD environment variable or
 * prompted interactively, so it never ends up in the shell history.
 */
const readline = require('readline');
const db = require('../db/database');

async function promptHidden(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = (s) => { if (!rl.stdoutMuted) rl.output.write(s); };
  return new Promise((resolve) => {
    rl.question(question, (answer) => { rl.close(); process.stdout.write('\n'); resolve(answer); });
    rl.stdoutMuted = true;
  });
}

(async () => {
  const username = process.argv[2];
  if (!username || !/^[A-Za-z0-9_.-]{1,64}$/.test(username)) {
    console.error('Uso: npm run create-user -- <usuario>  (letras, números, _ . -)');
    process.exit(1);
  }
  const password = process.env.EKG_NEW_PASSWORD || await promptHidden('Contraseña: ');
  if (!password || password.length < 8) {
    console.error('La contraseña debe tener al menos 8 caracteres.');
    process.exit(1);
  }
  db.db.prepare(
    'INSERT INTO users (username, password) VALUES (?, ?) ON CONFLICT(username) DO UPDATE SET password = excluded.password'
  ).run(username, password);
  console.log(`Usuario "${username}" guardado.`);
  process.exit(0);
})();

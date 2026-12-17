// De browsertests met een lagere voorrang: draaien ze terwijl je iets anders doet (een game, Discord), dan gaat dat voor en
// worden de tests alleen wat trager. Windows geeft die voorrang door aan alles wat dit start (Playwright en de browsers).
// Gebruik: npm run e2e  (of npm run e2e -- -g "duo battle" voor een paar tests)
import os from 'os';
import { spawn } from 'child_process';
import { createRequire } from 'module';
os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
// (direct met node, zonder shell: dan blijft een filter als "duo|touch" heel)
const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
const child = spawn(process.execPath, [cli, 'test', ...process.argv.slice(2)], { stdio: 'inherit' });
child.on('exit', code => process.exit(code ?? 1));

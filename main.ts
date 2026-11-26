// Ledger Lane — make.fun entry program (Node 22, standard library only).
// The site lives in this directory's app/ folder: plain static files a browser
// opens at app/index.html (ES modules, CSS, no build step), everything it runs,
// styles or shows loaded from its own files, nothing over the network.
//
// This program hands the site in: it copies app/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json with the vendored
// make.fun library. vendor/makefun-frontend.ts is the kit's copy, unchanged:
// the scorer requires dossier.json to be byte for byte what its own copy
// writes. Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: at most 4 screenshots, each at most 256 KiB; app/ at most
// 993 files and directories and 16 MiB in all; the dossier text at most
// 160 KiB. The entry is refused if it is past any of them.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

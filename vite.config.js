import { defineConfig } from 'vite';
import fs from 'fs';
import path from 'path';

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

export default defineConfig({
  plugins: [
    {
      name: 'copy-game-assets',
      closeBundle() {
        const dirs = ['Font', 'Graphics', 'Sound', 'Targets', 'special_dot'];
        for (const d of dirs) {
          copyDir(d, path.resolve('dist', d));
        }
        const files = ['manifest.json', 'sw.js'];
        for (const f of files) {
          if (fs.existsSync(f)) {
            fs.copyFileSync(f, path.resolve('dist', f));
          }
        }
      }
    }
  ]
});

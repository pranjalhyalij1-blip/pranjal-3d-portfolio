// Copies dist/index.html to dist/404.html so deep links like /gallery work on GitHub Pages.
import { copyFileSync } from 'node:fs';
copyFileSync('dist/index.html', 'dist/404.html');
console.log('postbuild: wrote dist/404.html');

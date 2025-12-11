const fs = require('fs-extra');
const path = require('path');

const srcDir = path.join(__dirname, '../../app/build');
const destDir = path.join(__dirname, '../app-build');

console.log('Copying React build to desktop/app-build...');

fs.copySync(srcDir, destDir, { overwrite: true });

console.log('Done!');

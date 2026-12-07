import {generateIcons} from './generate-icons.mjs';
import {build} from 'esbuild';
import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outfile:'dist/app.js',bundle:true,platform:'browser',format:'esm',target:'es2022'});

await generateIcons();

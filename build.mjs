import {generateIcons} from './generate-icons.mjs';
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js','login-institucional.svg','sigst-wordmark.svg'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outdir:'dist',entryNames:'[name]',chunkNames:'assets/[name]-[hash]',assetNames:'assets/[name]-[hash]',bundle:true,splitting:true,minify:true,platform:'browser',format:'esm',target:'es2022'});

await generateIcons();

// Arte original completa; apenas o enquadramento visual no login é ajustado por CSS.
await writeFile('dist/login-sigst.avif',Buffer.from((await readFile('branding/sigst-original-1024.b64','utf8')).trim(),'base64'));

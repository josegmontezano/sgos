import {generateIcons} from './generate-icons.mjs';
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js','login-institucional.svg','sigst-wordmark.svg'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outdir:'dist',entryNames:'[name]',chunkNames:'assets/[name]-[hash]',assetNames:'assets/[name]-[hash]',bundle:true,splitting:true,minify:true,platform:'browser',format:'esm',target:'es2022'});

await generateIcons();

// Arte original completa; apenas o enquadramento visual no login é ajustado por CSS.
const municipalLogo=Buffer.from((await readFile('branding/municipal-login-hd.b64','utf8')).trim(),'base64');
const {createHash}=await import('node:crypto');
if(createHash('sha256').update(municipalLogo).digest('hex')!=='8ff29411954642c316327534b9f53cc06688d1f19f5b4ae6c87436b9b6d52363')throw Error('Logo municipal divergente do arquivo validado');
await writeFile('dist/municipal-login-hd.avif',municipalLogo);

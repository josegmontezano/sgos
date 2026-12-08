import sharp from 'sharp';
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outdir:'dist',entryNames:'[name]',chunkNames:'assets/[name]-[hash]',assetNames:'assets/[name]-[hash]',bundle:true,splitting:true,minify:true,platform:'browser',format:'esm',target:'es2022'});

const logo=await readFile('branding/sigst-completa.svg');
await writeFile('dist/sigst-completa.svg',logo);
await sharp(logo).resize(1254,1254).png().toFile('dist/sigst-completa.png');
// Compatibilidade com links anteriores: mesma arte integral.
await sharp(logo).resize(1254,1254).webp({quality:95}).toFile('dist/sigst-logo.webp');
await copyFile('dist/sigst-completa.png','dist/sigst-logo.png');
const symbol=await sharp(logo).extract({left:55,top:335,width:460,height:375}).png().toBuffer();
await sharp(symbol).resize(28,28,{fit:'contain',background:'#ffffff'}).extend({top:2,bottom:2,left:2,right:2,background:'#ffffff'}).png().toFile('dist/app-icon-32.png');
for(const n of [192,512])await sharp(logo).resize(n,n,{fit:'contain',background:'#ffffff'}).png().toFile('dist/app-icon-'+n+'.png');

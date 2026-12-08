import sharp from 'sharp';
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outdir:'dist',entryNames:'[name]',chunkNames:'assets/[name]-[hash]',assetNames:'assets/[name]-[hash]',bundle:true,splitting:true,minify:true,platform:'browser',format:'esm',target:'es2022'});

// Cópia otimizada da arte original de 2048 x 2048, preservando todo o desenho.
const logo=Buffer.from((await readFile('branding/sigst-original-1024.b64','utf8')).trim(),'base64');
const {createHash}=await import('node:crypto');
if(createHash('sha256').update(logo).digest('hex')!=='7915d5fcee375e01705e76bdca6f12988cb74b698bb2a2078a4cd1384cfea0ab')throw Error('Arquivo de marca divergente');
const meta=await sharp(logo).metadata();
if(meta.width!==1024||meta.height!==1024)throw Error('Dimensões da marca inválidas');
await writeFile('dist/sigst-completa.avif',logo);
await sharp(logo).png().toFile('dist/sigst-completa.png');
await sharp(logo).webp({quality:95}).toFile('dist/sigst-logo.webp');
await copyFile('dist/sigst-completa.png','dist/sigst-logo.png');
// Mantém URL anterior compatível, agora com a imagem original incorporada.
await writeFile('dist/sigst-completa.svg','<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><image width="1024" height="1024" href="data:image/webp;base64,'+(await readFile('dist/sigst-logo.webp')).toString('base64')+'"/></svg>');
const symbol=await sharp(logo).extract({left:50,top:275,width:370,height:303}).png().toBuffer();
await sharp(symbol).resize(28,28,{fit:'contain',background:'#ffffff'}).extend({top:2,bottom:2,left:2,right:2,background:'#ffffff'}).png().toFile('dist/app-icon-32.png');
for(const n of [192,512])await sharp(logo).resize(n,n,{fit:'contain',background:'#ffffff'}).png().toFile('dist/app-icon-'+n+'.png');

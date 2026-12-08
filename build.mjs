import sharp from 'sharp';
import {createHash} from 'node:crypto';
import {build} from 'esbuild';
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','logo-sjm.webp','logo-sjm-transparente.svg','favicon.svg','manifest.webmanifest','sw.js'])await copyFile('public/'+file,'dist/'+file);
await build({entryPoints:['public/app.js'],outdir:'dist',entryNames:'[name]',chunkNames:'assets/[name]-[hash]',assetNames:'assets/[name]-[hash]',bundle:true,splitting:true,minify:true,platform:'browser',format:'esm',target:'es2022'});

const logo=Buffer.from((await readFile('branding/sigst-wordmark.b64','utf8')).trim(),'base64');
const blobHash=createHash('sha1').update(Buffer.from('blob '+logo.length+'\0')).update(logo).digest('hex');
if(blobHash!=='62cfbed9bbc7557b26ba95f8895b7c55415e3ef2')throw Error('Marca SIGST divergente do arquivo validado');
await writeFile('dist/sigst-logo.webp',logo);
await sharp(logo).png().toFile('dist/sigst-logo.png');
const symbol=await sharp(logo).extract({left:0,top:0,width:119,height:100}).png().toBuffer();
for(const n of [32,192,512]){const side=Math.round(n*.78),pad=n-side;await sharp(symbol).resize(side,side,{fit:'contain',background:'#ffffff'}).extend({top:Math.floor(pad/2),bottom:Math.ceil(pad/2),left:Math.floor(pad/2),right:Math.ceil(pad/2),background:'#ffffff'}).png().toFile('dist/app-icon-'+n+'.png')}

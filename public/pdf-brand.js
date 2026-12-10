// Identidade institucional compartilhada por documentos SIGST.
const navy=[8,38,107],green=[8,116,67],yellow=[255,184,0],gray=[77,96,121];
export const pdfText=v=>String(v??'Não informado').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[\u2013\u2014\u2192]/g,'-').replace(/\u2022/g,'-');
const emission=v=>new Date(v||Date.now()).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'});
let logoPromise;
async function logo(src){try{const img=new Image();img.src=src;await img.decode();const canvas=document.createElement('canvas');const factor=Math.min(3,1200/img.naturalWidth);canvas.width=Math.round(img.naturalWidth*factor);canvas.height=Math.round(img.naturalHeight*factor);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return {data:canvas.toDataURL('image/png'),w:canvas.width,h:canvas.height}}catch{return null}}
export async function createPdfBrand(doc,{title,subtitle='',issuedAt,margin=12}){
 const W=doc.internal.pageSize.getWidth(),H=doc.internal.pageSize.getHeight(),M=margin;
 const [municipal,sigst]=await(logoPromise||(logoPromise=Promise.all([logo('/logo-sjm-transparente.svg'),logo('/sigst-wordmark.svg')])));
 const at=emission(issuedAt),usable=W-2*M;
 doc.setProperties({title:'SIGST | '+title,author:'Secretaria Municipal de Saúde de São João de Meriti',subject:'Sistema Integrado de Gestão de Serviços Tecnológicos'});
 function tx(v,x,y,size=9,color=navy,bold=false,opt={}){doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);doc.text(pdfText(v),x,y,opt)}
 function drawLogo(img,x,y,w,h,fallback){if(!img){tx(fallback,x,y+h/2,9,navy,true);return}const scale=Math.min(w/img.w,h/img.h);doc.addImage(img.data,'PNG',x+(w-img.w*scale)/2,y+(h-img.h*scale)/2,img.w*scale,img.h*scale)}
 function header(){doc.setFillColor(255,255,255);doc.rect(0,0,W,49,'F');drawLogo(municipal,M,5,42,15,'SÃO JOÃO DE MERITI');drawLogo(sigst,W-M-44,5,44,15,'SIGST - SAÚDE MERITI');
 tx('SECRETARIA MUNICIPAL DE SAÚDE',M,25,9,navy,true);
 tx('São João de Meriti | Sistema Integrado de Gestão de Serviços Tecnológicos',M,30,8,gray);
 doc.setFillColor(...navy);doc.rect(M,33,usable*.55,1.4,'F');doc.setFillColor(...green);doc.rect(M+usable*.55,33,usable*.30,1.4,'F');doc.setFillColor(...yellow);doc.rect(M+usable*.85,33,usable*.15,1.4,'F');
 tx(title,M,41,14,navy,true);
 let y=46;if(subtitle){doc.setFont('helvetica','normal');doc.setFontSize(9);const lines=doc.splitTextToSize(pdfText(subtitle),usable);doc.setTextColor(...gray);doc.text(lines,M,y);y+=lines.length*4}return y+4;
 }
 function finish(){const total=doc.getNumberOfPages();for(let i=1;i<=total;i++){doc.setPage(i);doc.setDrawColor(207,219,234);doc.line(M,H-13,W-M,H-13);tx('SIGST - Saúde Meriti | Uso institucional',M,H-8,7.5,gray);tx('Emissão: '+at,W-M,H-8,7.5,gray,false,{align:'right'});tx('sigst.vercel.app',M,H-4,7,gray);tx('Página '+i+' de '+total,W-M,H-4,7,gray,false,{align:'right'})}return doc}
 return {header,finish,W,H,M,usable,tx};
}
export async function printInstitutional(title,context=''){
 const prev=document.title,meta=document.querySelector('.report-brand .print-context');const stamp=document.querySelector('.report-brand .print-issued');if(stamp){const scope=stamp.textContent.split(' · ').slice(1).join(' · ');stamp.textContent='Emissão: '+emission(Date.now())+(scope?' · '+scope:'')}
 if(meta)meta.textContent=context;
 if(title)document.title=title;
 const logos=[...document.querySelectorAll('.report-brand img,.print-heading img')];
 try{await Promise.all(logos.map(img=>img.decode().catch(()=>{})));window.print()}finally{document.title=prev}
}

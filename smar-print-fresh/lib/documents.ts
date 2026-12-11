import { PDFDocument } from 'pdf-lib';

async function prepareImage(file:File, targetRatio:number, crop:boolean, enhance:boolean):Promise<Uint8Array>{
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const outW=1200, outH=Math.max(1,Math.round(outW/targetRatio));
  canvas.width=outW;canvas.height=outH;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('এই ব্রাউজারে Image Editor চালু করা যাচ্ছে না।');
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,outW,outH);
  if(enhance)ctx.filter='brightness(1.04) contrast(1.05) saturate(1.03)';
  const sourceRatio=bitmap.width/bitmap.height;
  let sx=0,sy=0,sw=bitmap.width,sh=bitmap.height;
  if(crop){if(sourceRatio>targetRatio){sw=bitmap.height*targetRatio;sx=(bitmap.width-sw)/2;}else{sh=bitmap.width/targetRatio;sy=(bitmap.height-sh)/2;}}
  const scale=Math.min(outW/sw,outH/sh);
  const dw=sw*scale,dh=sh*scale;
  ctx.drawImage(bitmap,sx,sy,sw,sh,(outW-dw)/2,(outH-dh)/2,dw,dh);
  bitmap.close();ctx.filter='none';
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('ছবি প্রসেস করা যায়নি।')),'image/jpeg',0.92));
  return new Uint8Array(await blob.arrayBuffer());
}

export async function makePhotoPdf(files: File[], perPage: number, marginMm = 8, crop = false, enhance = true) {
  const pdf = await PDFDocument.create();
  const pageW = 595.28, pageH = 841.89; // A4 points
  const margin = marginMm * 72 / 25.4;
  const cols = Math.max(1, Math.ceil(Math.sqrt(perPage)));
  const rows = Math.max(1, Math.ceil(perPage / cols));
  const cellW = (pageW - margin * 2) / cols;
  const cellH = (pageH - margin * 2) / rows;
  for (let i = 0; i < files.length; i++) {
    if (i % perPage === 0) pdf.addPage([pageW, pageH]);
    const page = pdf.getPages()[pdf.getPages().length - 1];
    const slot = i % perPage;
    const col = slot % cols, row = Math.floor(slot / cols);
    const box = { x: margin + col * cellW, y: pageH - margin - (row + 1) * cellH, width: cellW, height: cellH };
    const bytes=await prepareImage(files[i],box.width/box.height,crop,enhance);
    const image=await pdf.embedJpg(bytes);
    const scale=Math.min((box.width-8)/image.width,(box.height-8)/image.height);
    const width=image.width*scale,height=image.height*scale;
    page.drawImage(image,{x:box.x+(box.width-width)/2,y:box.y+(box.height-height)/2,width,height});
  }
  return await pdf.save();
}

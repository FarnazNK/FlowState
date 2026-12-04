import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const run = promisify(execFile);
export const MAX_PDF_BYTES = 2 * 1024 * 1024;
export function decodePdf(base64:string): Buffer {
 if (base64.length > Math.ceil(MAX_PDF_BYTES/3)*4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) throw new Error('Invalid PDF encoding');
 const bytes=Buffer.from(base64,'base64');
 if(bytes.length>MAX_PDF_BYTES || bytes.toString('ascii',0,5)!=='%PDF-' || bytes.toString('base64')!==base64) throw new Error('Invalid PDF');
 return bytes;
}
let processing = false;
export async function parsePdf(base64:string):Promise<string>{
 if(process.env.FLOWSTATE_DOCLING_ENABLED!=='true') throw new Error('PDF parsing disabled');
 const bytes=decodePdf(base64);
 if(processing) throw new Error('PDF parser busy');
 processing=true;
 let dir:string|undefined;
 try{
  dir=await mkdtemp(join(tmpdir(),'flowstate-pdf-'));
  const file=join(dir,'input.pdf');
  await writeFile(file,bytes,{mode:0o600});
  const {stdout}=await run(process.env.FLOWSTATE_PYTHON || 'python3',[resolve('scripts/docling_pdf.py'),file],{
   timeout:120000,killSignal:'SIGKILL',maxBuffer:256*1024,encoding:'utf8',
   env:{PATH:process.env.PATH,HOME:process.env.HOME,HF_HOME:process.env.HF_HOME,PYTHONUTF8:'1'}
  });
  const text=stdout.trim();
  if(text.length<40||text.length>12000)throw new Error('Invalid extraction length');
  return text;
 }finally{
  try{if(dir)await rm(dir,{recursive:true,force:true});}finally{processing=false;}
 }
}

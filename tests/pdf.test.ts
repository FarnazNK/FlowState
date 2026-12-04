import { describe,it,expect } from 'vitest';
import { decodePdf,MAX_PDF_BYTES } from '../src/server/pdf.js';
describe('PDF input validation',()=>{
 it('accepts a canonical base64 PDF header',()=>expect(decodePdf(Buffer.from('%PDF-1.7').toString('base64')).toString()).toBe('%PDF-1.7'));
 it('rejects non-PDF data',()=>expect(()=>decodePdf(Buffer.from('hello').toString('base64'))).toThrow());
 it('rejects malformed base64',()=>expect(()=>decodePdf('%%%')).toThrow());
 it('rejects oversized data',()=>expect(()=>decodePdf(Buffer.alloc(MAX_PDF_BYTES+1).toString('base64'))).toThrow());
});

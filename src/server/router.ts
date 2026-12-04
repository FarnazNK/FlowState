import { initTRPC, TRPCError } from '@trpc/server';
import {timingSafeEqual} from 'node:crypto';
import { Effect } from 'effect';
import { z } from 'zod';
import { service, AppLayer } from './service.js';
import { Repository } from './db.js';
import { IntakeModel } from './intake.js';
import type { IncomingMessage } from 'node:http';
import { hasOperatorSession } from './auth.js';
import { parsePdf, MAX_PDF_BYTES } from './pdf.js';
export type ApiContext={authorization?:string; headers?:IncomingMessage['headers']; method?:string};
const t=initTRPC.context<ApiContext>().create();
const protectedProcedure=t.procedure.use(async ({ctx,next})=>{
 const token=process.env.FLOWSTATE_API_TOKEN;

 const supplied=ctx.authorization?.startsWith('Bearer ')?ctx.authorization.slice(7):'';
 const a=Buffer.from(supplied),b=Buffer.from(token??'');
 if(token&&Buffer.byteLength(token)>=32&&a.length===b.length&&timingSafeEqual(a,b))return next();
 const origin=process.env.BETTER_AUTH_URL;
 if(ctx.method==='POST'&&(!origin||ctx.headers?.origin!==new URL(origin).origin))throw new TRPCError({code:'UNAUTHORIZED',message:'Origin required'});
 if(await hasOperatorSession(ctx.headers))return next();
 throw new TRPCError({code:'UNAUTHORIZED',message:'Operator access required'});
});
const validWorkflowName=z.string().trim().min(1).max(120);
const runState=z.enum(['pending','running','approval','completed','failed']);
const id=z.string().uuid();
const cursor=z.object({createdAt:z.string().datetime(),id});
const page=z.object({limit:z.number().int().min(1).max(50).default(25),cursor:cursor.optional()});
async function execute<T,E extends {_tag:string}>(program:Effect.Effect<T,E,Repository | IntakeModel>):Promise<T>{
 const result=await Effect.runPromise(Effect.either(Effect.provide(program,AppLayer)));
 if(result._tag==='Right')return result.right;
 if(result.left._tag==='NotFound')throw new TRPCError({code:'NOT_FOUND',message:'Resource not found'});
 if(result.left._tag==='ModelUnavailable')throw new TRPCError({code:'PRECONDITION_FAILED',message:'AI extraction is not configured on the server'});
 if(result.left._tag==='ModelFailure')throw new TRPCError({code:'BAD_GATEWAY',message:'AI extraction could not complete'});
 if(result.left._tag==='InvalidTransition')throw new TRPCError({code:'CONFLICT',message:'Invalid or stale state transition'});
 throw new TRPCError({code:'INTERNAL_SERVER_ERROR',message:'Database operation failed'});
}
export const appRouter=t.router({
 parsePdf:protectedProcedure.input(z.object({base64:z.string().max(Math.ceil(MAX_PDF_BYTES/3)*4)})).mutation(async({input})=>{try{return {text:await parsePdf(input.base64)}}catch{throw new TRPCError({code:'BAD_REQUEST',message:'PDF conversion failed or disabled; use a local PDF under 2 MB and 25 pages'})}}),
 workflows:protectedProcedure.input(page.extend({search:z.string().trim().max(120).optional(),status:z.enum(['draft','active','paused']).optional()})).query(({input})=>execute(service.list(input))),
 createWorkflow:protectedProcedure.input(z.object({name:validWorkflowName})).mutation(({input})=>execute(service.create(input.name))),
 activateWorkflow:protectedProcedure.input(z.object({id})).mutation(({input})=>execute(service.activate(input.id))),
 runs:protectedProcedure.input(page.extend({workflowId:id})).query(({input})=>execute(service.runs(input.workflowId,input))),
 startRun:protectedProcedure.input(z.object({workflowId:id})).mutation(({input})=>execute(service.start(input.workflowId))),
 events:protectedProcedure.input(z.object({runId:id,before:z.number().int().positive().optional()})).query(({input})=>execute(service.events(input.runId,input.before))),
 intake:protectedProcedure.input(z.object({runId:id,text:z.string().min(40).max(12000)})).mutation(({input})=>execute(service.intake(input.runId,input.text))),
 transition:protectedProcedure.input(z.object({runId:id,expected:runState,next:runState})).mutation(({input})=>execute(service.transition(input.runId,input.expected,input.next)))
});
export type AppRouter=typeof appRouter;

import { betterAuth } from 'better-auth';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { pool } from './db.js';

export function createAuth(provision = false) {
 const secret = process.env.BETTER_AUTH_SECRET;
 const baseURL = process.env.BETTER_AUTH_URL;
 const email = process.env.FLOWSTATE_OPERATOR_EMAIL?.trim().toLowerCase();
 if (!secret || secret.length < 32 || !baseURL || !email) throw new Error('Operator account authentication is not configured');
 const url = new URL(baseURL);
 if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname))) throw new Error('HTTPS required');
 return betterAuth({
  database: pool, secret, baseURL: url.origin, trustedOrigins: [url.origin],
  emailAndPassword: { enabled: true, disableSignUp: !provision, minPasswordLength: 12 },
  rateLimit: { enabled: true }
 });
}
let instance: ReturnType<typeof createAuth> | undefined;
export function getAuth(){ return instance ??= createAuth(); }
export async function hasOperatorSession(headers: IncomingMessage['headers'] | undefined): Promise<boolean> {
 if (!headers) return false;
 try {
  const session = await getAuth().api.getSession({ headers: fromNodeHeaders(headers) });
  return !!session && session.user.email.toLowerCase() === process.env.FLOWSTATE_OPERATOR_EMAIL?.trim().toLowerCase();
 } catch { return false; }
}
export async function handleAuth(req: IncomingMessage,res: ServerResponse){
 try { await toNodeHandler(getAuth())(req,res); }
 catch { if(!res.headersSent) res.writeHead(503,{'cache-control':'no-store'}); res.end(); }
}

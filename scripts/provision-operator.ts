import 'dotenv/config';
import { createAuth } from '../src/server/auth.js';
import { pool } from '../src/server/db.js';
const email = process.env.FLOWSTATE_OPERATOR_EMAIL?.trim().toLowerCase();
const password = process.env.FLOWSTATE_OPERATOR_PASSWORD;
try {
 if(!email || !password || password.length < 12) throw new Error('Set operator email and a password of at least 12 characters');
 await createAuth(true).api.signUpEmail({ body: { email, password, name: 'FlowState operator' } });
 console.log('Operator provisioned. Remove FLOWSTATE_OPERATOR_PASSWORD from the environment.');
} catch { console.error('Provisioning failed. Check the auth schema, configuration and whether the account already exists.'); process.exitCode=1; }
finally { await pool.end(); }

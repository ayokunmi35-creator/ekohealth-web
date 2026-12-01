import { configured, checkOrigin, notConfigured, redirect, clearSession } from '../../lib/server';
export async function POST(req:Request){if(!configured())return notConfigured();if(!checkOrigin(req))return new Response('Forbidden',{status:403});const r=redirect('/');clearSession(r);return r;}

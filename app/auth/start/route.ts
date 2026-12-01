import {proxy} from '../../../lib/server';
export const runtime='nodejs';
export async function POST(req:Request){return proxy(req,'/auth/start')}

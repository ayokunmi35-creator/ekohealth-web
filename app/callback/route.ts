import {proxy} from '../../lib/server';
export const runtime='nodejs';
export async function GET(req:Request){return proxy(req,'/callback')}

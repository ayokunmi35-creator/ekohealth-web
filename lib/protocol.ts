export const fields = ['full_name','date_of_birth','email','phone_number'] as const;
export type Field = typeof fields[number];
export type Identity = Partial<Record<Field,string>>;
export type Scope = 'login'|'profile';
export function validIdentity(raw:unknown):Identity {if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Invalid identity');const out:Identity={};const record=raw as Record<string,unknown>;if(Object.keys(record).some(k=>!fields.includes(k as Field)))throw Error('Unexpected attributes');for(const f of fields){const v=record[f];if(v===undefined)continue;if(typeof v!=='string'||v.length>(f==='email'?254: f==='full_name'?160:40)||/[\x00-\x1f\x7f]/.test(v))throw Error('Invalid attribute');out[f]=v;}if(out.date_of_birth&&!/^\d{4}-\d{2}-\d{2}$/.test(out.date_of_birth))throw Error('Invalid date');return out;}

import test from 'node:test';import assert from 'node:assert/strict';import {keyFromHex,seal,open,challenge,validateExchange,random,equal,isTrustedFormOrigin} from '../lib/protocol.ts';
const key=keyFromHex('11'.repeat(32));
test('PKCE RFC 7636 vector',()=>assert.equal(challenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'),'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM'));
test('encrypted cookie rejects tampering, expiry, wrong purpose and key',()=>{const value={expires:1000,subject:'sample'};const token=seal(value,key,'session');assert.deepEqual(open(token,key,'session',999),value);assert.equal(open(token,key,'session',1000),null);assert.equal(open(token,key,'flow',0),null);assert.equal(open(token,keyFromHex('22'.repeat(32)),'session',0),null);const b=Buffer.from(token,'base64url');b[29]^=1;assert.equal(open(b.toString('base64url'),key,'session',0),null)});
test('login receives only subject, not identity',()=>{assert.deepEqual(validateExchange({subject:'sub',scope:'login'},'login'),{subject:'sub'});assert.throws(()=>validateExchange({subject:'sub',scope:'login',identity:{}},'login'))});
test('profile requires same subject and supported attributes',()=>{assert.deepEqual(validateExchange({subject:'sub',scope:'profile',identity:{full_name:'Synthetic Test'}},'profile','sub').identity,{full_name:'Synthetic Test'});assert.throws(()=>validateExchange({subject:'another',scope:'profile',identity:{}},'profile','sub'));assert.throws(()=>validateExchange({subject:'sub',scope:'profile',identity:{nin:'x'}},'profile','sub'));assert.throws(()=>validateExchange({subject:'sub',scope:'login'},'profile','sub'))});
test('state random and exact comparison',()=>{const a=random();assert.equal(a.length,43);assert.ok(equal(a,a));assert.ok(!equal(a,random()));assert.ok(!equal(a,''))});

const site='https://ekohealth-web-staging.up.railway.app';
const trusted=(headers)=>isTrustedFormOrigin(new Headers(headers),site);
test('same-origin browser form works with normal or privacy-suppressed origin',()=>{
 assert.ok(trusted({origin:site,'sec-fetch-site':'same-origin'}));
 assert.ok(trusted({origin:site}));
 assert.ok(trusted({origin:'null','sec-fetch-site':'same-origin'}));
 assert.ok(trusted({'sec-fetch-site':'same-origin'}));
 assert.ok(trusted({referer:site+'/'}));
});
test('cross-origin, opaque and missing evidence are rejected',()=>{
 assert.equal(trusted({origin:'https://evil.example','sec-fetch-site':'same-origin'}),false);
 assert.equal(trusted({origin:site,'sec-fetch-site':'cross-site'}),false);
 assert.equal(trusted({origin:'null','sec-fetch-site':'same-site'}),false);
 assert.equal(trusted({origin:'null','sec-fetch-site':'cross-site'}),false);
 assert.equal(trusted({origin:'null'}),false);
 assert.equal(trusted({referer:site+'.evil.example/'}),false);
 assert.equal(trusted({referer:'not a url'}),false);
 assert.equal(trusted({}),false);
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validIdentity} from '../lib/protocol.ts';
test('approved fields only',()=>assert.deepEqual(validIdentity({full_name:'Synthetic User'}),{full_name:'Synthetic User'}));
test('reject unexpected and malformed attributes',()=>{for(const x of [{nin:'123'},{full_name:7},{email:'bad\nvalue'},{date_of_birth:'yesterday'}])assert.throws(()=>validIdentity(x))});

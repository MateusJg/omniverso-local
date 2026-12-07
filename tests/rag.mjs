import assert from 'node:assert/strict';
import {fragment,cosine} from '../rag.mjs';
assert.equal(fragment([['Página 1','hola']])[0].location,'Página 1');
assert.equal(fragment([['Texto','x'.repeat(1800)]]).length,2);
assert.equal(fragment([['Texto','  ']]).length,0);
assert.equal(cosine([1,0],[1,0]),1);
assert.equal(cosine([1,0],[0,1]),0);
assert.equal(cosine([1],[1,2]),-1);
console.log('RAG: 6 pruebas unitarias correctas');

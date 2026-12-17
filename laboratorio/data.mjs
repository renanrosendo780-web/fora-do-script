export function csv(raw){
 const s=raw.replace(/^\uFEFF/,'');const line=s.split(/\r?\n/,1)[0].replace(/"(?:[^"]|"")*"/g,'');
 const delim=[';',',','\t'].sort((a,b)=>line.split(b).length-line.split(a).length)[0];
 const records=[];let row=[],value='',quoted=false,closed=false;
 function field(){row.push(value);value='';closed=false}
 function record(){field();if(row.some(v=>v.trim()))records.push(row);row=[]}
 for(let i=0;i<s.length;i++){const ch=s[i];if(quoted){if(ch==='"'){if(s[i+1]==='"'){value+='"';i++}else{quoted=false;closed=true}}else value+=ch;continue}
 if(ch===delim){field();continue}if(ch==='\n'||ch==='\r'){if(ch==='\r'&&s[i+1]==='\n')i++;record();continue}
 if(ch==='"'&&!value&&!closed){quoted=true;continue}if(closed||ch==='"')throw Error('Aspas inválidas no CSV.');value+=ch}
 if(quoted)throw Error('CSV com aspas abertas.');if(row.length||value||closed)record();
 const headers=(records.shift()||[]).map(x=>x.trim());if(headers.length<2||headers.some(x=>!x)||new Set(headers).size!==headers.length)throw Error('Cabeçalho inválido ou duplicado.');
 const rows=records.map((r,i)=>{if(r.length!==headers.length)throw Error('Quantidade de colunas incorreta no registro '+(i+2)+'.');return Object.fromEntries(headers.map((h,j)=>[h,r[j]]))});
 if(!rows.length)throw Error('O CSV não tem registros.');return {headers,rows};
}
const allowed=['trim','uppercase','altered-only'];
export function recipe(o){if(!o||o.format!=='fora-workflow/1'||!Array.isArray(o.steps)||o.steps.some(x=>!allowed.includes(x)))throw Error('Receita incompatível.');let r={format:o.format,steps:[...new Set(o.steps)]};for(let k of ['ka','qa','kb','qb']){if(typeof o[k]!=='string'||o[k].length>200)throw Error('Mapeamento incompatível.');r[k]=o[k]}return r;}
export function compare(L,R,o){
 const left=side(L,o.ka,o.qa,'Matriz',o.steps||[]),right=side(R,o.kb,o.qb,'Filial',o.steps||[]);
 return [...new Set([...left.keys(),...right.keys()])].map(id=>{const l=left.get(id),r=right.get(id),old=l?.qty??null,n=r?.qty??null,delta=(n??0)-(old??0);return {id,name:r?.name||l?.name||id,old,new:n,delta,kind:!l?'Adicionado':!r?'Removido':delta?'Alterado':'Igual',a:l?.record??null,b:r?.record??null}})
 .filter(x=>!o.steps?.includes('altered-only')||x.kind!=='Igual');
}
function side(t,key,q,label,steps){if(!key||!q||key===q||!t.headers.includes(key)||!t.headers.includes(q))throw Error(label+': escolha colunas diferentes de código e quantidade.');let m=new Map();
 t.rows.forEach((record,i)=>{let id=record[key];if(steps.includes('trim'))id=id.trim();if(steps.includes('uppercase'))id=id.toUpperCase();const raw=record[q].trim().replace(',','.');if(!id.trim())throw Error(label+': código vazio no registro '+(i+2)+'.');if(m.has(id))throw Error(label+': código duplicado “'+id+'”, registro '+(i+2)+'.');if(!/^\d+(\.\d+)?$/.test(raw)||!Number.isFinite(+raw))throw Error(label+': quantidade inválida no registro '+(i+2)+'.');m.set(id,{qty:+raw,record,name:record.produto||record.Produto||record.nome||record.Nome||id})});return m;
}
const escapeCell=x=>'"'+String(x??'').replace(/^[\t\r\n ]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';
export function report(rows){return '\uFEFFID;Produto;Matriz;Filial;Diferença;Status\r\n'+rows.map(r=>[escapeCell(r.id),escapeCell(r.name),r.old??'',r.new??'',r.delta,escapeCell(r.kind)].join(';')).join('\r\n')}
export const sampleLeft='id,produto,quantidade\n#1024,Cabos Ópticos 10m,240\n#1025,Conectores RJ45,1150\n#1026,Switch L2 24P,18\n#1027,Roteador Mesh V3,42\n#1028,Módulos SFP+ 10G,85';
export const sampleRight='id,produto,quantidade\n#1024,Cabos Ópticos 10m,240\n#1025,Conectores RJ45,1150\n#1026,Switch L2 24P,15\n#1027,Roteador Mesh V3,42\n#1028,Módulos SFP+ 10G,72\n#1029,Patch Panel,6';

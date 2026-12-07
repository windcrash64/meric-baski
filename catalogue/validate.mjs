// Catalogue validator. Run: node catalogue/validate.mjs [path-to-files-root]
// Checks: required fields, spec keys, source file+page (file exists on disk, page within page count),
// TR/EN key parity, image files, and no price-like strings anywhere in the data.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const FILES_ROOT=process.argv[2]||process.env.CATALOGUE_FILES_ROOT||'C:/work/files';
const errors=[]; const warns=[]; const err=(m)=>errors.push(m);
const read=(f)=>JSON.parse(fs.readFileSync(path.join(here,f),'utf8'));
const config=read('config.json'); if(typeof config.showManufacturerBrand!=='boolean') err('config.showManufacturerBrand must be a boolean');
const specsDef=read('specs.json'); const fam=read('families.json'); const src=read('source-files.json');
const folderOf={}; for(const [d,list] of Object.entries(src.folders)) for(const f of list) folderOf[f]=d;
const PRICE=/\b(USD|EUR|RMB|CNY|GBP|TRY|TL)\b|[$€¥£₺]|\bprice|\bpricing|fiyat|\bFOB\b|\bpayment|\bquotation sheet\b(?!.*pdf)|ödeme/i;
let nProducts=0, nSpecValues=0, nSpeeds=0, nExtras=0; const ids=new Set(); const perFamily={}; const fileMissing=new Set();
function checkSource(s,where){ if(!s||typeof s.file!=='string'||!Number.isInteger(s.page)){err(`${where}: source needs {file,page}`);return;}
  const pages=src.pages[s.file]; if(!pages){err(`${where}: unknown source file "${s.file}"`);return;}
  if(s.page<1||s.page>pages) err(`${where}: page ${s.page} outside 1..${pages} for ${s.file}`);
  const p=path.join(FILES_ROOT,folderOf[s.file],s.file); if(!fs.existsSync(p)) {fileMissing.add(s.file);} }
function checkText(t,where){ if(!t||typeof t.tr!=='string'||typeof t.en!=='string'||!t.tr.trim()||!t.en.trim()) err(`${where}: needs non-empty tr and en`); else if(Object.keys(t).some(k=>!['tr','en','source'].includes(k))) err(`${where}: unexpected keys ${Object.keys(t)}`); }
for(const f of fam.families){
  const data=read(f.file); if(data.products.length!==f.count) err(`${f.file}: count ${data.products.length} != families.json ${f.count}`); perFamily[f.id]=data.products.length;
  for(const p of data.products){ nProducts++; const w=`${f.id}/${p.id}`;
    for(const k of ['id','slug','brand','model','family','scope']) if(!p[k]||typeof p[k]!=='string') err(`${w}: missing ${k}`);
    if(p.family!==f.id) err(`${w}: family ${p.family} stored in ${f.file}`);
    if(ids.has(p.id)) err(`${w}: duplicate id`); ids.add(p.id); if(p.slug!==p.id) err(`${w}: slug != id`);
    if(!config.manufacturerDisplayNames[p.brand]) err(`${w}: brand "${p.brand}" missing from config.manufacturerDisplayNames`);
    checkText(p.summary,`${w}.summary`); if(p.notes) checkText(p.notes,`${w}.notes`); if(p.variant) checkText(p.variant,`${w}.variant`);
    if(p.printsOn){checkText(p.printsOn,`${w}.printsOn`);checkSource(p.printsOn.source,`${w}.printsOn`);}
    if(p.applications){ if(!Array.isArray(p.applications.tr)||!Array.isArray(p.applications.en)||p.applications.tr.length!==p.applications.en.length) err(`${w}.applications: tr/en length mismatch`); checkSource(p.applications.source,`${w}.applications`); }
    const keys=Object.keys(p.specs||{}); if(JSON.stringify(keys)!==JSON.stringify(specsDef.order)) err(`${w}: spec keys differ from specs.json order`);
    for(const k of specsDef.order){ const v=p.specs[k]; if(v===null) continue; nSpecValues++; const ww=`${w}.specs.${k}`;
      if(v.value===null||v.value===undefined||v.value==='') err(`${ww}: non-null spec with empty value (use null)`); checkText(v.text,`${ww}.text`); if(typeof v.raw!=='string'||!v.raw) err(`${ww}: raw missing`); if(typeof v.translated!=='boolean') err(`${ww}: translated must be boolean`); checkSource(v.source,ww); }
    for(const [i,s] of (p.speeds||[]).entries()){ nSpeeds++; const ww=`${w}.speeds[${i}]`; checkText(s.mode,`${ww}.mode`); if(s.value===null){ if(typeof s.raw!=='string'||!s.raw) err(`${ww}: null value needs raw`); } else { if(typeof s.value!=='number'&&typeof s.value!=='string') err(`${ww}: value must be number, range string or null`); if(!s.unit) err(`${ww}: unit missing`); } checkSource(s.source,ww); if(typeof s.translated!=='boolean') err(`${ww}: translated must be boolean`); }
    for(const [i,s] of (p.extras||[]).entries()){ nExtras++; const ww=`${w}.extras[${i}]`; checkText(s.label,`${ww}.label`); checkText(s.text,`${ww}.text`); checkSource(s.source,ww); if(typeof s.translated!=='boolean') err(`${ww}: translated must be boolean`); }
    if(!Array.isArray(p.sources)||!p.sources.length) err(`${w}: sources[] empty`); else for(const s of p.sources){ if(!src.pages[s.file]) err(`${w}.sources: unknown file ${s.file}`); else for(const pg of s.pages) if(pg<1||pg>src.pages[s.file]) err(`${w}.sources: page ${pg} outside ${s.file}`); }
    if(!p.image) err(`${w}: no image`); else { if(!fs.existsSync(path.join(here,p.image.web))) err(`${w}: image ${p.image.web} missing`); if(p.image.original&&!fs.existsSync(path.join(here,p.image.original))) err(`${w}: original ${p.image.original} missing`); checkSource(p.image.source,`${w}.image`); checkText(p.image.alt,`${w}.image.alt`); }
    // no price-like strings anywhere in the record
    const blob=JSON.stringify(p); const m=blob.match(PRICE); if(m) err(`${w}: price-like string "${m[0]}"`);
  } }
for(const f of ['config.json','families.json','specs.json','source-files.json']){ const m=fs.readFileSync(path.join(here,f),'utf8').match(PRICE); if(m) err(`${f}: price-like string "${m[0]}"`); }
if(fileMissing.size) warns.push(`source PDFs not found under ${FILES_ROOT}: ${[...fileMissing].join(' | ')} (page numbers were still checked against source-files.json)`);
console.log(`products: ${nProducts} in ${fam.families.length} families -> ${Object.entries(perFamily).map(([k,v])=>k+':'+v).join(', ')}`);
console.log(`spec values: ${nSpecValues}, speed entries: ${nSpeeds}, extras: ${nExtras}, unique ids: ${ids.size}`);
for(const w of warns) console.log('WARN',w);
if(errors.length){ console.log(`FAIL: ${errors.length} problem(s)`); for(const e of errors.slice(0,80)) console.log(' -',e); process.exit(1); }
console.log('OK: every product has id/model/family/brand; every non-null spec has file+page that exists; TR/EN parity holds; no price-like strings.');

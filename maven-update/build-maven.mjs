import { mkdir, readFile, writeFile, cp, access, rm } from 'node:fs/promises';
import { resolve, dirname, join } from 'node:path';

const source = resolve(process.env.MAVEN_CATALOG || 'catalog');
const out = resolve(process.env.MAVEN_OUTPUT || 'dist');
const data = JSON.parse((await readFile(join(source,'catalog.json'),'utf8')).replace(/^\uFEFF/,''));
const {families, products} = data;
if (!products.length || !families.length) throw new Error('The catalogue is empty.');
const family = new Map(families.map(f => [f.id, f]));
if (new Set(products.map(p => p.id)).size !== products.length) throw new Error('Duplicate model slug.');
for (const p of products) {
  if (!/^[a-z0-9-]+$/.test(p.id) || !family.has(p.family)) throw new Error('Invalid product: '+p.id);
  if (p.image) await access(join(source,'images',p.image.split('/').pop()));
}
await rm(out,{recursive:true,force:true});
await mkdir(out,{recursive:true});
await cp(join(source,'images'),join(out,'catalog-images'),{recursive:true});
await cp('maven.css',join(out,'maven.css'));
await cp('maven-client.mjs',join(out,'maven-client.mjs'));
let logo = '';
for (const asset of ['brand/maven-logo.svg','public/brand/maven-logo.svg','maven-logo.svg']) {
  try { await cp(asset,join(out,'maven-logo.svg')); logo = '/maven-logo.svg'; break; } catch(e) { if(e.code !== 'ENOENT') throw e; }
}
const origin = process.env.MAVEN_SITE_URL || 'https://meric-baski.vercel.app';
const pages = [];
const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img = p=> p.image ? '<img src="/catalog-images/'+encodeURIComponent(p.image.split('/').pop())+'" alt="'+esc(p.model)+'" loading="lazy">' : '';
const localized = (v,l)=>typeof v==='object' && v ? v[l]||'' : v||'';
const segments = {home:['',''],list:['makineler','machines'],applications:['uygulamalar','applications'],company:['kurumsal','company'],quote:['teklif-al','request-a-quote'],contact:['iletisim','contact']};
const route = (l,key,suffix='')=>('/'+[l==='en'?'en':'',segments[key][l==='en'?1:0],suffix].filter(Boolean).join('/')).replace(/\/?$/,'/');
const oldFamilies = [['uv-flatbed-baski-makineleri','uv-flatbed-printers','uv-flatbed'],['uv-hibrit-baski-makineleri','uv-hybrid-printers','uv-hybrid'],['eko-solvent-baski-makineleri','eco-solvent-printers','eco-solvent'],['dtf-baski-sistemleri','dtf-printing-systems','dtf'],['sublimasyon-baski-sistemleri','dye-sublimation-systems','sublimation'],['uv-dtf-kristal-etiket-makineleri','uv-dtf-crystal-label-printers','uv-dtf'],['kesim-makineleri','cutting-systems','cutting']];
async function output(path, content) {
  const file = join(out,path,'index.html');
  await mkdir(dirname(file),{recursive:true});
  await writeFile(file,content);
}
for (const l of ['tr','en']) {
  const t = (tr,en)=> l==='tr'?tr:en;
  const url = (key,suffix)=>route(l,key,suffix);
  const other = l==='tr'?'en':'tr';
  const name = t('Makine kataloğu','Machine catalogue');
  const brand = logo ? '<img src="'+logo+'" alt="Maven">' : 'MAVEN';
  const text = t('Endüstriyel dijital baskı makineleri','Industrial digital printing equipment');
  const familyOptions = families.map(f=>'<option value="'+esc(f.id)+'">'+esc(f[l])+'</option>').join('');
  const productCards = products.map(p=>'<article class="card" data-family="'+esc(p.family)+'" data-term="'+esc([p.model,family.get(p.family)[l],localized(p.summary,l)].join(' '))+'"><a href="'+url('list',p.id)+'"><div class="card-image">'+img(p)+'</div><div class="card-info"><span class="label">'+esc(family.get(p.family)[l])+'</span><h2>'+esc(p.model)+'</h2><span class="card-arrow" aria-hidden="true">↗</span></div></a></article>').join('');
  const nav = '<a href="'+url('list')+'">'+name+'</a><a href="'+t('/uygulamalar/','/en/applications/')+'">'+t('Uygulamalar','Applications')+'</a><a href="'+url('company')+'">'+t('Kurumsal','Company')+'</a><a href="'+url('contact')+'">'+t('İletişim','Contact')+'</a>';
  async function page(key,title,body,suffix='',description=text) {
    const path=url(key,suffix); const alternate=route(other,key,suffix);
    pages.push(path);
    await output(path,'<!doctype html><html lang="'+l+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' · Maven</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(origin+path)+'"><link rel="alternate" hreflang="'+other+'" href="'+esc(origin+alternate)+'"><link rel="alternate" hreflang="'+l+'" href="'+esc(origin+path)+'"><link rel="stylesheet" href="/maven.css"><script type="module" src="/maven-client.mjs"></script></head><body><header class="shell top"><a class="brand" href="'+url('home')+'">'+brand+'</a><nav aria-label="'+t('Ana menü','Main navigation')+'">'+nav+'<a class="lang" href="'+alternate+'" lang="'+other+'" hreflang="'+other+'">'+other.toUpperCase()+'</a></nav></header><main class="shell">'+body+'</main><footer class="shell footer"><a class="brand" href="'+url('home')+'">'+brand+'</a><span>'+text+'</span><a href="'+url('quote')+'">'+t('Teklif talebi','Quote request')+'</a></footer></body></html>');
  }
  const featured = products.find(p=>p.id==='aj-3220' && p.image && p.status==='verified') || products.find(p=>p.image && p.status==='verified') || products[0];
  const familyLinks = families.map(f=>'<a href="'+url('list')+'?family='+encodeURIComponent(f.id)+'">'+esc(f[l])+' <span aria-hidden="true">↗</span></a>').join('');
  const featureSpecs = (featured.specs || []).slice(0,3).map(s=>'<div><dt>'+esc(s[l])+'</dt><dd>'+esc(localized(s.value,l))+'</dd></div>').join('');
  await page('home','Maven','<section class="hero"><div><span class="label">'+text+'</span><h1>'+esc(featured.model)+'</h1><p>'+esc(localized(featured.summary,l))+'</p><dl class="hero-specs">'+featureSpecs+'</dl><div class="actions"><a class="button" href="'+url('list',featured.id)+'">'+t('Modeli incele','View model')+' ↗</a><a href="'+url('list')+'">'+name+' ↗</a></div></div><a class="feature" href="'+url('list',featured.id)+'">'+img(featured)+'<span>'+esc(family.get(featured.family)[l])+'</span></a></section><section class="section"><h2>'+t('Makine aileleri','Machine families')+'</h2><div class="families">'+familyLinks+'</div></section>');
  await page('list',name,'<section class="intro"><h1>'+name+'</h1><p>'+t('Modelleri makine ailesine göre filtreleyin veya model adıyla arayın.','Filter by machine family or search for a model.')+'</p></section><section aria-label="'+name+'"><div class="filters"><label>'+t('Model ara','Find a model')+'<input data-search type="search"></label><label>'+t('Makine ailesi','Machine family')+'<select data-filter><option value="">'+t('Tüm aileler','All families')+'</option>'+familyOptions+'</select></label></div><p data-empty hidden>'+t('Eşleşen model bulunamadı.','No matching models.')+'</p><div class="grid">'+productCards+'</div></section>');
  const applications = [
    {id:'uv-flatbed',title:t('Rijit yüzeylere baskı','Printing on rigid substrates'),copy:t('Düz tabla UV makinelerinin baskı alanını, tabela ve levha işlerinizin boyutlarıyla karşılaştırın.','Compare the printable area of UV flatbed machines with the dimensions of your signage and sheet work.')},
    {id:'uv-roll',title:t('Rulo malzemeye baskı','Printing on roll media'),copy:t('Rulodan ruloya UV modellerini baskı genişliğine göre inceleyin.','Explore roll-to-roll UV models by print width.')},
    {id:'dtf',title:t('Tekstile film transferi','Film transfers for textiles'),copy:t('Tekstil DTF sistemleri için baskı genişliği ve kafa yapılandırmalarını inceleyin.','Review print widths and printhead configurations for textile DTF systems.')},
    {id:'uv-dtf',title:t('UV film transferi','UV film transfers'),copy:t('Ürün dekorasyonu ve etiket işleri için UV DTF modellerini inceleyin.','Explore UV DTF models for product decoration and label work.')},
    {id:'sublimation',title:t('Süblimasyon transferi','Dye sublimation transfer'),copy:t('Süblimasyon modellerini baskı genişliği ve kafa seçeneklerine göre inceleyin.','Explore dye sublimation models by print width and printhead options.')},
    {id:'label',title:t('Dijital etiket baskısı','Digital label printing'),copy:t('Dijital etiket ailesindeki modelleri ve katalogda listelenen teknik özellikleri inceleyin.','Explore digital label models and their published specifications.')},
  ];
  const applicationsTitle = t('Uygulamalar','Applications');
  await page('applications',applicationsTitle,'<section class="intro"><h1>'+applicationsTitle+'</h1><p>'+t('İşinize uygun baskı teknolojisini ve ilgili makine modellerini inceleyin.','Find printing technologies and models for the work you do.')+'</p><div class="grid application-grid">'+applications.filter(a=>family.has(a.id)).map(a=>'<article class="card"><div class="card-info"><h2>'+a.title+'</h2><p>'+a.copy+'</p><a class="button" href="'+url('list')+'?family='+a.id+'">'+t('Modelleri incele','View models')+' ↗</a></div></article>').join('')+'</div></section>');
  for (const p of products) {
    const summary = localized(p.summary,l);
    const notes = localized(p.notes,l);
    const rows = (p.specs||[]).map(s=>'<tr><th scope="row">'+esc(s[l])+'</th><td>'+esc(localized(s.value,l))+'</td></tr>').join('');
    const variants = p.variants?.length > 1 ? '<p>'+t('Model seçenekleri','Model variants')+' · '+p.variants.map(esc).join(' / ')+'</p>' : '';
    const brochure = /^AIN SERIES PRINTER\./i.test(p.source?.file) ? t('AIN Seri Makineler Kataloğu','AIN Series Printer Catalogue') : /^AIN DTF SUPER/i.test(p.source?.file) ? t('AIN DTF Super Kataloğu','AIN DTF Super Catalogue') : p.model+' '+t('teknik broşürü','technical brochure');
    const document = p.source?.file ? '<p class="source">'+t('Kaynak','Source')+' · '+esc(brochure)+(p.source.page?' · '+t('s.','p.')+' '+esc(p.source.page):'')+'</p>' : '';
    await page('list',p.model,'<a class="back" href="'+url('list')+'">← '+name+'</a><section class="hero product"><div><span class="label">'+esc(family.get(p.family)[l])+'</span><h1>'+esc(p.model)+'</h1>'+(summary?'<p>'+esc(summary)+'</p>':'')+'<a class="button" href="'+url('quote')+'?model='+encodeURIComponent(p.id)+'">'+t('Teklif talebi hazırla','Prepare quote request')+' ↗</a></div><div class="feature">'+img(p)+'</div></section><section class="section"><h2>'+t('Teknik özellikler','Specifications')+'</h2>'+variants+(rows?'<table><tbody>'+rows+'</tbody></table>':'')+(notes?'<p class="note">'+esc(notes)+'</p>':'')+document+'</section>',p.id,summary||text);
  }
  await page('company',t('Kurumsal','Company'),'<section class="intro"><h1>Maven</h1><p>'+t('Maven, endüstriyel dijital baskı makineleri portföyünü Türkçe ve İngilizce bir katalogda sunar. Ürün sayfalarında model bilgilerini, teknik özellikleri ve üretici kaynaklarını inceleyebilirsiniz.','Maven brings its industrial digital printing portfolio together in a Turkish and English catalogue. Product pages include model information, specifications and manufacturer references.')+'</p><a class="button" href="'+url('list')+'">'+name+' ↗</a></section><section class="section"><h2>'+t('Maven portföyü','Maven portfolio')+'</h2><div class="families">'+familyLinks+'</div></section>');
  await page('contact',t('İletişim','Contact'),'<section class="intro"><h1>'+t('İletişim','Contact')+'</h1><p>'+t('İlgilendiğiniz makine için paylaşabileceğiniz bir teklif talebi hazırlayın.','Prepare a quote request you can share for the machine you’re interested in.')+'</p><a class="button" href="'+url('quote')+'">'+t('Teklif talebi hazırla','Prepare quote request')+' ↗</a></section>');
  const q = t('Teklif talebi','Quote request');
  await page('quote',q,'<section class="intro"><h1>'+q+'</h1><p>'+t('Talebi düzenleyip kopyalayarak kendi iletişim kanalınızdan paylaşabilirsiniz.','Edit and copy the request to share through your own contact channel.')+'</p><div class="request"><label>'+t('Model','Model')+'<select data-model><option value="">'+t('Model seçin','Select a model')+'</option>'+products.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.model)+'</option>').join('')+'</select></label><label>'+t('Talep metni','Request text')+'<textarea data-request rows="7" data-template="'+t('Merhaba, {model} için fiyat, teslim süresi ve kurulum bilgisi rica ediyorum.','Hello, I would like pricing, lead time and installation details for {model}.')+'"></textarea></label><button class="button" data-copy>'+t('Metni kopyala','Copy text')+'</button><p aria-live="polite" data-copy-status data-ok="'+t('Kopyalandı.','Copied.')+'" data-error="'+t('Seçili metni elle kopyalayabilirsiniz.','Copy the selected text manually.')+'"></p></div></section>');
  const redirect = (from,to)=>output(from,'<!doctype html><html lang="'+l+'"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url='+esc(to)+'"></head><body><a href="'+esc(to)+'">'+name+'</a></body></html>');
  for (const entry of oldFamilies) await redirect(url('list',entry[l==='tr'?0:1]),url('list')+(family.has(entry[2])?'?family='+entry[2]:''));
}
await writeFile(join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(p=>'<url><loc>'+esc(origin+p)+'</loc></url>').join('')+'</urlset>');
await writeFile(join(out,'robots.txt'),'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n');
console.log('Built '+pages.length+' pages for '+products.length+' models.');

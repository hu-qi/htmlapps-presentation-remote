// Simplified Chinese coverage: dictionary completeness, default-language
// selection, localStorage priority and the tr() fallback chain. Runs the real
// production T / COPY dictionaries and the real initLanguage/tr/setLanguage
// functions; it is not browser layout or rendering testing.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
const app=JSON.parse(fs.readFileSync(new URL('../app.config.json',import.meta.url),'utf8'));
const source=fs.readFileSync(process.env.I18N_HTML||new URL('../src/index.template.html',import.meta.url),'utf8');
const extractBlock=(startMarker,endMarker)=>source.slice(source.indexOf(startMarker),source.indexOf(endMarker,source.indexOf(startMarker)));
const T=vm.runInNewContext(extractBlock('const T={','const $=s=>document.querySelector')+'\n;T',{});
const COPY=vm.runInNewContext(extractBlock('const COPY = {','const defaults = {')+'\n;COPY',{});
function sourceFunction(name){
 const lines=source.split('\n');
 const start=lines.findIndex(line=>line.startsWith(`function ${name}(`));
 assert.ok(start>=0,`Production function ${name} exists`);
 const end=lines[start].trimEnd().endsWith('}')?start:lines.findIndex((line,i)=>i>start&&line==='}');
 return lines.slice(start,end+1).join('\n');
}
function languageHarness({lang='ja',stored=null,browserLanguage='en-US'}={}){
 const saved=new Map();if(stored!==null)saved.set(`${app.slug}:language`,stored);
 const nodes=[],byId=new Map();
 const markup=source.slice(0,source.indexOf('<script>'));
 function element(attributes={},text=''){
  const el={attributes,dataset:{},textContent:text,title:attributes.title||'',events:{},
   setAttribute(name,value){this.attributes[name]=value},getAttribute(name){return this.attributes[name]??null},
   addEventListener(name,handler){this.events[name]=handler}};
  for(const [key,value] of Object.entries(attributes))if(key.startsWith('data-'))el.dataset[key.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=value;
  return el;
 }
 for(const m of markup.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>([^<]*)/gi)){
  const attrs=Object.fromEntries([...m[2].matchAll(/([\w-]+)="([^"]*)"/g)].map(x=>[x[1],x[2]]));
  if(!attrs.id&&!Object.keys(attrs).some(k=>k.startsWith('data-i18n')))continue;
  const el=element(attrs,m[3]);nodes.push(el);if(attrs.id)byId.set('#'+attrs.id,el);
 }
 const $=selector=>{if(!byId.has(selector))byId.set(selector,element());return byId.get(selector)};
 const $$=selector=>nodes.filter(el=>selector.slice(1,-1) in el.attributes);
 const ctx={APP_CONFIG:app,document:{documentElement:{lang:''}},navigator:{language:browserLanguage},$:$,$$,
  state:{lang,pairing:null},localStorage:{getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)},
  updateUiText(){},refreshLoadedDocumentText(){},renderRemotePresenterView(){},renderConnectionRecoveryUi(){},renderWakeLockUi(){},renderSlideJumpDialog(){},renderCommandStatus(){},renderTimerUi(){},renderMotionUi(){}};
 vm.createContext(ctx);
 vm.runInContext(sourceFunction('tr'),ctx);
 vm.runInContext(source.slice(source.indexOf('const T={'),source.indexOf('const $=s=>document.querySelector')),ctx);
 vm.runInContext(sourceFunction('applyI18n'),ctx);
 vm.runInContext(sourceFunction('setLanguage'),ctx);
 vm.runInContext(sourceFunction('initLanguage'),ctx);
 return {ctx,$,nodes,saved};
}
test('T.zh mirrors the T.en key set with no empty values',()=>{
 const enKeys=Object.keys(T.en).sort(),zhKeys=Object.keys(T.zh).sort();
 assert.deepEqual(zhKeys,enKeys);
 for(const key of zhKeys)assert.ok(String(T.zh[key]).trim().length>0,`T.zh.${key} is not empty`);
});
test('pairing component COPY.zh mirrors COPY.en with no empty values',()=>{
 assert.ok(COPY.zh,'COPY.zh exists');
 const enKeys=Object.keys(COPY.en).sort(),zhKeys=Object.keys(COPY.zh).sort();
 assert.deepEqual(zhKeys,enKeys);
 for(const key of zhKeys)assert.ok(String(COPY.zh[key]).trim().length>0,`COPY.zh.${key} is not empty`);
});
test('every data-i18n* key used in markup has a zh value',()=>{
 const used=new Set();
 for(const m of source.matchAll(/data-i18n(?:-title|-aria-label|-placeholder)?="([^"]+)"/g))used.add(m[1]);
 const missing=[...used].filter(key=>T.zh[key]==null);
 assert.deepEqual(missing,[]);
});
test('zh applies text, titles, aria labels and placeholders without empty output',()=>{
 const {ctx,nodes}=languageHarness({lang:'zh'});
 vm.runInContext('applyI18n()',ctx);
 assert.equal(ctx.document.documentElement.lang,'zh-CN');
 for(const el of nodes){
  for(const attr of ['data-i18n','data-i18n-title','data-i18n-aria-label','data-i18n-placeholder']){
   if(!(attr in el.attributes))continue;
   const value=attr==='data-i18n'?el.textContent:attr==='data-i18n-title'?el.title:el.getAttribute(attr==='data-i18n-aria-label'?'aria-label':'placeholder');
   assert.ok(value&&String(value).trim().length>0,`${attr}=${el.attributes[attr]} renders empty text`);
  }
 }
});
test('initLanguage defaults zh* to zh, ja* to ja and everything else to en',()=>{
 for(const [browserLanguage,expected] of [['zh-CN','zh'],['zh-TW','zh'],['ZH','zh'],['ja-JP','ja'],['en-US','en'],['fr-FR','en'],['','en']]){
  const {ctx}=languageHarness({browserLanguage});
  ctx.state.lang='ja';
  vm.runInContext('initLanguage()',ctx);
  assert.equal(ctx.state.lang,expected,`navigator.language=${JSON.stringify(browserLanguage)}`);
 }
});
test('initLanguage honours a saved valid choice before the browser language',()=>{
 for(const [stored,browserLanguage,expected] of [['zh','en-US','zh'],['ja','zh-CN','ja'],['en','ja-JP','en']]){
  const {ctx}=languageHarness({stored,browserLanguage});
  vm.runInContext('initLanguage()',ctx);
  assert.equal(ctx.state.lang,expected,`saved=${stored}`);
 }
});
test('initLanguage ignores invalid saved values and falls back to en when the browser language is empty',()=>{
 for(const stored of ['fr','zh-CN','',null]){
  const {ctx}=languageHarness({stored,browserLanguage:''});
  ctx.state.lang='ja';
  vm.runInContext('initLanguage()',ctx);
  assert.equal(ctx.state.lang,'en',`saved=${JSON.stringify(stored)}`);
 }
});
test('setLanguage accepts ja/en/zh, persists the choice and rejects unknown values',()=>{
 const {ctx,saved}=languageHarness({});
 for(const lang of ['zh','en','ja']){
  vm.runInContext(`setLanguage(${JSON.stringify(lang)})`,ctx);
  assert.equal(ctx.state.lang,lang);
  assert.equal(saved.get(`${app.slug}:language`),lang);
 }
 vm.runInContext('setLanguage("fr")',ctx);
 assert.equal(ctx.state.lang,'ja');
 assert.equal(saved.get(`${app.slug}:language`),'ja');
});
test('tr falls back zh → en → ja and never returns an empty string',()=>{
 const {ctx}=languageHarness({lang:'zh'});
 vm.runInContext('state.lang="zh"',ctx);
 vm.runInContext('delete T.zh.helpTitle',ctx);
 try{assert.equal(vm.runInContext('tr("helpTitle")',ctx),T.en.helpTitle);}
 finally{vm.runInContext(`T.zh.helpTitle=${JSON.stringify(T.zh.helpTitle)}`,ctx);}
 vm.runInContext('state.lang="zh"',ctx);
 assert.equal(vm.runInContext('tr("previewRequesting")',ctx),T.ja.previewRequesting,'ja-only key falls back through en to ja');
 assert.equal(vm.runInContext('tr("missingKey")',ctx),'missingKey');
});
test('zh keeps the language button cycling to Japanese with a localized label',()=>{
 const {ctx,$}=languageHarness({lang:'zh'});
 vm.runInContext('applyI18n()',ctx);
 const button=$('#languageButton');
 assert.equal(button.textContent,'日');
 assert.equal(button.getAttribute('aria-label'),'切换到日语');
 assert.equal(button.title,'切换到日语');
});
test('README.zh.md and docs/*.zh.md pair with their base documents',()=>{
 const root=new URL('../',import.meta.url);
 const docs=[...fs.readdirSync(new URL('docs/',root))].filter(name=>name.endsWith('.md')&&!name.endsWith('.ja.md')&&!name.endsWith('.zh.md'));
 assert.ok(fs.existsSync(new URL('README.zh.md',root)),'README.zh.md exists');
 const missing=docs.filter(name=>!fs.existsSync(new URL(`docs/${name.replace(/\.md$/,'.zh.md')}`,root)));
 assert.deepEqual(missing,[]);
});
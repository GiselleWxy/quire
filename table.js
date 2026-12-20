'use strict';
const el = id => document.getElementById(id);
let zh = navigator.language.startsWith('zh');
const t = (en, cn) => zh ? cn : en;
const label = n => n ?? '–';
const qty = (n,s) => n+' '+s+(n===1?'':'s');
let proof, run, row = 1, issue = -1, dirty = false;
function words() {
  document.documentElement.lang = zh ? 'zh' : 'en';
  const labels = {
    lang:['中文','EN'], edition:['Bindery notes / No. 01','装订室手记  /  第一号'],
    desc:['Plan the sheets of a booklet. Fold a proof before you print.','先排好一叠纸，再把它折成一本书。印刷前，先在这里校一遍。'],
    pLabel:['Pages','总页数'],lLabel:['Max / sig.','每帖纸张上限'],bLabel:['Binding','装订方向'],
    left:['Left','左订'],right:['Right','右订'],make:['Rebuild plan','重新排版'],
    stack:['Press order','印刷顺序'],swap:['Plant an error','试放错页'],
    slugs:['Front L R   /   Back L R','正面 左 右　/　背面 左 右'],
    check:['Check proof','校对'],save:['Save TXT','下载 TXT'],
    hint:['One sheet per line, outside first. A dash marks a blank. Edit or paste a stack here, then check it. Rebuild replaces your edits.','一行一张，从外向内，半角短横线表示空白。可直接粘贴页序表校对。重新排版会替换手工修改。'],
    folded:['After folding','折好之后'],problem:['Next mismatch','下一处错页'],print:['Print checklist','打印校样单'],
    footer:['Landscape paper · Turn on the short edge · Fold once down the centre. Test one sheet first.','横放纸张，短边翻页，沿中线对折。先打样一张检查朝向。']
  };
  for (const [id,pair] of Object.entries(labels)) el(id).textContent = t(...pair);
  el('prev').setAttribute('aria-label',t('Previous sheet','上一张'));
  el('next').setAttribute('aria-label',t('Next sheet','下一张'));
}
function readJob() {
  return Fold.job(el('pages').value, el('limit').value, el('binding').value);
}
function message(text,bad) {
  el('status').textContent = text;
  el('status').parentElement.classList.toggle('bad',bad);
}
function invalidate() {
  proof = null;
  for (const id of ['faces','sequence','all','stats','ref','range']) el(id).replaceChildren();
  for (const id of ['prev','next','swap','save','problem','print']) el(id).disabled = true;
  message(t('Edited · Check the proof or rebuild the plan.','已改动，请校对，或重新排版。'),true);
  dirty = true;
}
function evaluate(rebuild = false, keep = false) {
  invalidate();
  try {
    run = readJob();
    if (rebuild) el('rows').value = Fold.impose(run);
    proof = Fold.prove(run, el('rows').value);
  } catch(e) {
    if (!(e instanceof Fold.ProofError)) throw e;
    const errors = {
      pages:t('Use 1–8192 pages.','总页数应为 1 至 8192 的整数。'),
      limit:t('Use 1–32 sheets per signature.','每帖纸张上限应为 1 至 32 的整数。'),
      binding:t('Select left or right.','请选择左订或右订。'),
      text:t('Proof exceeds 65,536 characters.','页序表超过 65,536 字符。'),
      count:t('Expected one row per sheet.','纸张数与行数不符。'),
      columns:t('Expected four slots per row.','每行应有四个以空白分隔的页码。'),
      slot:t('Expected a page number or a single hyphen.','请填有效页码或单个半角短横线。')
    };
    message(errors[e.code]+(e.row?t(' Row ',' 行 ')+e.row:'')+(e.col?t(' · slot ',' · 栏 ')+e.col:''),true);
    dirty=false;
    return;
  }
  dirty=false;
  const n = proof.errors.length, b = 4 * run.sheets - run.pages;
  el('stats').textContent = t(qty(run.sizes.length,'signature')+' · '+qty(run.sheets,'sheet')+' · '+qty(b,'blank'),
                             run.sizes.length+' 帖　'+run.sheets+' 张纸　'+b+' 页留白');
  message(n ? t(n+' misplaced slots',n+' 处错页') : t('✓ In reading order','✓ 折页后顺序正确'),!!n);
  el('problem').disabled = !n;
  el('save').disabled = el('print').disabled = !!n;
  el('swap').disabled = !!n;
  if (!keep) { issue=-1; row=1; }
  if (n) showIssue(keep ? Math.max(0, issue) : 0);
  else show(row);
}
function showIssue(i) {
  issue = i % proof.errors.length;
  const x = proof.errors[issue];
  const place = [t('front left','正左'),t('front right','正右'),t('back left','背左'),t('back right','背右')][x.col-1];
  message((issue+1)+' / '+proof.errors.length+'  ·  '+t('Line ','行 ')+x.row+' '+place+
    '  ·  '+label(x.actual)+t(' should be ',' 应为 ')+label(x.expected),true);
  show(x.row);
}
function show(index) {
  row = index;
  let before=0, sig=0;
  while (before + run.sizes[sig] < row) before += run.sizes[sig++];
  const size = run.sizes[sig];
  el('prev').disabled = row === 1;
  el('next').disabled = row === run.sheets;
  el('ref').textContent = t('Signature '+(sig+1)+' · Sheet '+(row-before)+' / '+size,
                            '第 '+(sig+1)+' 帖　纸张 '+(row-before)+' / '+size);
  const first = before * 4;
  el('range').textContent = t('Pages ','页码 ')+(first+1)+'–'+Math.min(run.pages,first+size*4);
  const block = proof.reading.slice(first, first + 4 * size);
  el('faces').replaceChildren();
  for (let side = 0; side < 2; ++side) {
    const fig=document.createElement('figure'), caption=document.createElement('figcaption');
    caption.textContent=side?t('Back','背面'):t('Front','正面');
    const sheet=document.createElement('div');
    sheet.className='sheet';
    for (let i = 0; i < 2; ++i) {
      const slot = block.find(s=>s.row===row && s.col===side*2+i+1);
      const tile=document.createElement('div'), number=document.createElement('span');
      tile.classList.toggle('blank',slot.actual===null);
      tile.classList.toggle('wrong',slot.actual!==slot.expected);
      number.textContent=label(slot.actual);
      tile.append(number); sheet.append(tile);
    }
    fig.append(caption,sheet); el('faces').append(fig);
  }
  el('sequence').replaceChildren();
  for (const item of block) {
    const btn=document.createElement('button');
    btn.textContent=label(item.actual);
    btn.classList.toggle('current',item.row===row);
    btn.classList.toggle('wrong',item.expected!==item.actual);
    btn.title=t('Line ','行 ')+item.row+t(' · expected ',' · 应为 ')+label(item.expected);
    btn.onclick=()=>item.actual===item.expected?show(item.row):showIssue(proof.errors.indexOf(item));
    el('sequence').append(btn);
  }
}
function printList() {
  const panel=el('all');
  panel.replaceChildren();
  if (!proof || proof.errors.length) {
    panel.textContent=t('Check the stack before printing.','请先完成校对。');return;
  }
  const title=document.createElement('h2');
  title.textContent='Quire / '+run.pages+' pp · '+el('binding').selectedOptions[0].text+' · '+el('stats').textContent;
  panel.append(title,el('footer').textContent);
  const table=document.createElement('table');
  const top=table.createTHead().insertRow();
  for (const s of (zh?['行','帖','张','正左','正右','背左','背右','核对']:['Line','Sig.','Sheet','Front L','Front R','Back L','Back R','Check'])) {
    const th=document.createElement('th'); th.textContent=s;top.append(th);
  }
  const body=table.createTBody();
  let i=0;
  run.sizes.forEach((size,sig)=>{
    for(let k=1;k<=size;++k) {
      const tr=body.insertRow();
      for(const v of [i+1,sig+1,k,...proof.rows[i++],'□']) tr.insertCell().textContent=label(v);
    }
  });
  panel.append(table);
}
el('job').onsubmit=e=>{e.preventDefault();evaluate(true)};
el('lang').onclick=()=>{zh=!zh;words();if(dirty)invalidate();else evaluate(false,true)};
for(const input of document.querySelectorAll('input,select,textarea'))input.oninput=invalidate;
el('check').onclick=()=>evaluate();
el('problem').onclick=()=>showIssue(issue+1);
el('prev').onclick=()=>show(row-1);
el('next').onclick=()=>show(row+1);
el('swap').onclick=()=>{
  const rows=proof.rows.map(line=>line.map(v=>v??'-'));
  const line=rows[row-1];
  [line[0],line[1]]=[line[1],line[0]];
  el('rows').value=rows.map(r=>r.join(' ')).join('\n')+'\n';
  evaluate();
};
el('save').onclick=()=>{
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([Fold.impose(run)],{type:'text/plain'}));
  a.href=url;a.download='quire-'+run.pages+'-'+run.limit+'-'+run.binding+'.txt';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
};
window.onbeforeprint=printList;
el('print').onclick=()=>window.print();
words();evaluate(true);

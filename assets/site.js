'use strict';
// Build only the split hint, and only after the user opens the disclosure.
const email = document.querySelector('.email');
if (email) {
  email.hidden = false;
  email.addEventListener('toggle', () => {
    const hint = email.querySelector('.hint');
    hint.replaceChildren();
    if (!email.open) return;
    hint.append('X@Y.Z');
    const parts = [[100,105,110,103,99,104,97,111],[97,109,115,115],[97,99,46,99,110]];
    parts.forEach((chars, i) => {
      const part = document.createElement('span');
      part.textContent = 'XYZ'[i] + ' = ' + String.fromCharCode(...chars);
      hint.append(part);
    });
  });
}
if (location.protocol !== 'file:') {
  for (const a of document.querySelectorAll('a[href*="index.html"]')) {
    if (a.origin===location.origin) a.href=a.href.replace(/index\.html(?=#|$)/, '');
  }
}
const legacy = {4:'',12:'publications',39:'grants',41:'codes'};
const requested = new URLSearchParams(location.search).get('page_id');
if (Object.hasOwn(legacy, requested) && document.querySelector('.hero')) {
  location.replace('./' + (legacy[requested] ? legacy[requested]+'/' : '') + (location.protocol==='file:'?'index.html':'') + location.hash);
}
const panel = document.querySelector('#catalog');
if (panel) {
  const bar = document.querySelector('.paperbar');
  const search = bar.querySelector('input');
  const tabs = [...bar.querySelectorAll('[role=tab]')];
  const sidebar = panel.querySelector('.topic-index');
  const topicButtons = panel.querySelector('.topic-buttons');
  const controls = panel.querySelector('.book-tools');
  const mobileTopics = panel.querySelector('.mobile-topics');
  const type = panel.querySelector('.entry-type');
  const toggle = controls.querySelector('.toggle');
  const reset = controls.querySelector('.reset');
  const status = controls.querySelector('[role=status]');
  const empty = panel.querySelector('.empty');
  const names = JSON.parse(panel.dataset.names);
  const sections = JSON.parse(panel.dataset.groups);
  const labelFor = key => tabs.find(t=>t.dataset.view===key).textContent;
  const split = s=>s.split(' ').filter(Boolean);
  const fold = s=>s.toLowerCase().replace(/[–—‑]/g,'-');
  const records = [...panel.querySelectorAll('article')].map(row => {
    const subjects = row.querySelector('.specific');
    const tags = {all:split(row.dataset.topics),...JSON.parse(row.dataset.scope)};
    const areas = split(row.dataset.areas);
    const group = row.closest('.catalog').id;
    const text = [...row.querySelector('.item').children].filter(n=>!n.classList.contains('subjects')).map(n=>n.textContent);
    const keywords = Object.entries(tags).flatMap(([key,list])=>list.map(k=>names[key][k]));
    const index = fold([...text,...keywords,...areas].join(' '));
    return {row,group,subjects,tags,areas,index};
  });
  let view='all', kind='all', topic='', expanded=true;
  let activeRows = [];
  const inView = r => view==='all'||r.areas.includes(view);
  const inType = r => kind==='all'||r.group===kind;
  const countOf = (list,word) => list.length+' '+(list.length===1 ? word : word+'s');
  function topicURL(key) {
    const params = new URLSearchParams();
    if (view!=='all') params.set('focus',view);
    if (kind!=='all') params.set('type',kind);
    if (key) params.set('topic',key);
    return params.size ? '#'+params : '';
  }
  function refreshContext() {
    const activeTab=tabs.find(tab=>tab.dataset.view===view);
    for(const tab of tabs){
      const on=tab===activeTab;
      tab.tabIndex=on?0:-1;
      tab.setAttribute('aria-selected',on);
    }
    panel.setAttribute('aria-labelledby',activeTab.id);
    const entries=records.filter(inView);
    const kinds=Object.entries(sections).filter(([key])=>entries.some(r=>r.group===key));
    if(!kinds.some(([key])=>key===kind))kind='all';
    type.replaceChildren(new Option('All types','all'), ...kinds.map(([k,label])=>new Option(label,k)));
    type.value=kind;
    activeRows=entries.filter(inType);
    const context=Object.entries(names[view]).map(([id,name])=>({
      id,name,count:activeRows.filter(r=>r.tags[view].includes(id)).length
    })).filter(t=>t.count);
    if (!context.some(t=>t.id===topic)) topic='';
    sidebar.hidden=mobileTopics.hidden=toggle.hidden=!context.length;
    panel.classList.toggle('no-topics',!context.length);
    const options=[{id:'',name:'All topics'},...context];
    mobileTopics.replaceChildren(...options.map(t=>new Option(t.name,t.id)));
    topicButtons.replaceChildren(...options.map(t=>{
      const el=document.createElement('button');
      el.type='button';
      el.dataset.choice=t.id;
      const span=document.createElement('span');
      span.textContent=t.name;
      el.append(span);
      if(t.count){
        const n=document.createElement('small');
        n.textContent=t.count;
        n.setAttribute('aria-hidden','true');
        el.append(n);
      }
      return el;
    }));
    for(const r of activeRows){
      if(!r.subjects)continue;
      const relevant=r.tags[view].filter(id=>!r.areas.some(area=>labelFor(area)===names[view][id]));
      r.subjects.replaceChildren(...relevant.map(key=>{
        const a=document.createElement('a');
        a.href=topicURL(key);
        a.dataset.topic=key;
        a.textContent=names[view][key];
        return a;
      }));
    }
  }
  function render(){
    mobileTopics.value=topic;
    for(const btn of topicButtons.children)btn.setAttribute('aria-pressed',btn.dataset.choice===topic);
    toggle.setAttribute('aria-checked',expanded);
    const terms=fold(search.value.trim()).split(/\s+/);
    const list=activeRows.filter(r=>(!topic||r.tags[view].includes(topic)) && terms.every(t=>r.index.includes(t)));
    const visible=new Set(list);
    const ordinals = new Map();
    for(const r of records){
      r.row.hidden=!visible.has(r);
      if (!r.row.hidden) {
        const ordinal=(ordinals.get(r.group)||0)+1;
        r.row.querySelector('.idx').textContent=String(ordinal).padStart(2,'0');
        ordinals.set(r.group,ordinal);
      }
      const desc=r.row.querySelector('.summary');
      if(desc)desc.hidden=!expanded;
    }
    for(const group of panel.querySelectorAll('.catalog')){
      group.hidden=!list.some(r=>r.group===group.id);
    }
    const papers=list.filter(r=>r.areas.length);
    const talks=list.filter(r=>r.group==='talks');
    const theses=list.filter(r=>r.group==='theses');
    status.textContent=[papers.length?countOf(papers,'paper'):'',talks.length?countOf(talks,'talk'):'',
      theses.length?theses.length+(theses.length===1?' thesis':' theses'):''].filter(Boolean).join(' · ')||'0 results';
    empty.hidden=!!list.length;
    reset.hidden=(!search.value&&!topic&&kind==='all');
  }
  function save(replace=false){
    const params=new URLSearchParams(topicURL(topic).slice(1));
    if(search.value)params.set('q',search.value);
    const url=location.href.split('#')[0]+(params.size?'#'+params:'');
    if(url!==location.href)history[replace?'replaceState':'pushState'](null,'',url);
  }
  function readURL(){
    const hash=location.hash.slice(1);
    const params=new URLSearchParams(hash);
    const focus=(params.get('focus')||hash).split(',')[0];
    view=Object.hasOwn(names,focus)?focus:'all';
    kind=params.get('type')||hash;
    topic=params.get('topic')||'';
    search.value=params.get('q')||'';
    refreshContext();
    render();
  }
  function changeView(key){
    view=key;
    kind='all';topic='';search.value='';
    refreshContext();render();save();
  }
  function changeTopic(key){
    topic=key;
    render();save();
  }
  tabs.forEach((btn,i)=>{
    btn.addEventListener('click',()=>changeView(btn.dataset.view));
    btn.addEventListener('keydown',event=>{
      const index={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(typeof index!=='number')return;
      event.preventDefault();tabs[index].focus();tabs[index].click();
    });
  });
  topicButtons.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button){
      changeTopic(button.dataset.choice);
      if(panel.getBoundingClientRect().top<0)bar.scrollIntoView({block:'start'});
    }
  });
  type.addEventListener('change',()=>{
    kind=type.value;
    refreshContext();render();save();
  });
  mobileTopics.addEventListener('change',()=>changeTopic(mobileTopics.value));
  search.addEventListener('input',()=>{render();save(true)});
  toggle.addEventListener('click',()=>{expanded=!expanded;render()});
  reset.addEventListener('click',()=>{changeView(view);search.focus({preventScroll:true})});
  panel.addEventListener('click',event=>{
    const a=event.target.closest('.subjects a');
    if(!a||event.ctrlKey||event.altKey||event.metaKey||event.shiftKey||event.button!==0)return;
    event.preventDefault();
    if(a.dataset.focus)changeView(a.dataset.focus);
    else {search.value='';changeTopic(a.dataset.topic)}
    bar.scrollIntoView({block:'start'});
    bar.querySelector('[aria-selected=true]').focus({preventScroll:true});
  });
  for(const jump of document.querySelectorAll('a[href="#top"],.skip')) {
    jump.addEventListener('click',event=>{
      event.preventDefault();
      if(jump.classList.contains('skip')){
        const main=document.querySelector('main');main.tabIndex=-1;main.focus();
      }else{
        document.querySelector('.brand').focus();window.scrollTo(0,0);
      }
    });
  }
  panel.setAttribute('role','tabpanel');
  bar.hidden=controls.hidden=false;
  window.addEventListener('popstate',readURL);
  window.addEventListener('pageshow',readURL);
  readURL();
}
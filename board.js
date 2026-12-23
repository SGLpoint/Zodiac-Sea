'use strict';
(() => {
const root = 'https://github.com/SGLpoint/Zodiac-Sea/issues';
const endpoint = 'https://api.github.com/repos/SGLpoint/Zodiac-Sea/issues';
const $ = id => document.getElementById(id);
const prefix = 'zodiac-sea.board.v1.';
const params = new URLSearchParams(location.search);
const read = key => {try {return localStorage.getItem(prefix + key)} catch {return null}};
const remember = (key, value) => {
  try {localStorage.setItem(prefix + key, value);return read(key) === value} catch {return false}
};
let lang = (params.get('lang') || read('language')) === 'zh' ? 'zh' : 'en';
let view='all', status='loading', current=[], page=1, more=false, error='', away=false;
const texts = {
  switch: ['中文', 'English'], brand: ['Zodiac Sea', '十二星宫'], title: ['Player Feedback', '玩家反馈'],
  jump: ['Read the board', '查看留言'], write: ['Leave feedback', '写下反馈'], type: ['Type','反馈类型'],
  idea: ['Idea','建议'], bug: ['Bug','问题'], palace: ['Palace','星宫'], version: ['Game version','游戏版本'],
  message: ['Message','留言内容'], ideaHint: ['What would make your next visit even better?', '你最喜欢哪个细节？还希望增加什么玩法？'],
  bugHint: ['What happened? What did you do just before it happened?', '遇到了什么问题？发生前你做了什么？'],
  privacy:['Sign in to GitHub and click Create to publish. Your post will be public. Leave out personal details.','用 GitHub 账号登录后，点绿色 Create 才会公开发布。请勿填写个人信息。'],
  review: ['Continue to GitHub','前往 GitHub'], community: ['Community board','公开留言板'],
  all:['All','全部'], ideas:['Ideas','建议'], bugs:['Bugs','问题'], filters:['Filter messages','筛选留言'],
  refresh:['Refresh','刷新留言'], retry:['Try again','重新加载'], more:['Older messages','查看更多留言'],
  empty:['No messages yet','还没有留言'], emptyHint:['Be the first to share your thoughts.','来分享你在十二星宫的体验吧。'],
  noIdeas:['No ideas yet','还没有建议'],noBugs:['No bugs reported','还没有问题报告'],
  play:['Play','进入游戏'],account:['Open issues only','显示未关闭的留言'],
  loading:['Loading messages…','正在读取留言…'], offline:['Can’t load messages','暂时无法读取留言'],
  reconnect:['Check your connection and try again.','请检查网络连接后再试。'],
  forward:['One last step. Check your draft in the GitHub tab, then scroll down and click Create.','还差一步。请在 GitHub 标签页检查内容，滑到底部并点 Create。'],
  invalid:['Write a message before continuing.','请先填写反馈内容。'],
  tooLong:['Please shorten this draft, then add details on GitHub.','请先简写，其他细节可在 GitHub 上补充。'],
  unavailable:['Open GitHub Issues below to see all posts.','可点下方 GitHub Issues 查看全部留言。']
};
const names = {
  all:['General','通用'], aries:['Aries','白羊宫'], taurus:['Taurus','金牛宫'], gemini:['Gemini','双子宫'],
  cancer:['Cancer','巨蟹宫'], leo:['Leo','狮子宫'], virgo:['Virgo','处女宫'], libra:['Libra','天秤宫'],
  scorpio:['Scorpio','天蝎宫'], sagittarius:['Sagittarius','射手宫'], capricorn:['Capricorn','摩羯宫'],
  aquarius:['Aquarius','水瓶宫'], pisces:['Pisces','双鱼宫']
};
const editions = {any:['Any version','不限版本'],web:['Web','网页版'],windows:['Windows','Windows 版'],portable:['Portable','便携版']};
const local = pair => pair[lang === 'zh' ? 1 : 0];
const t = id => local(texts[id] || texts.unavailable);
function fillSelect(el, options){
  const old = el.value;
  el.replaceChildren(...Object.entries(options).map(([key,pair])=>new Option(local(pair), key)));
  if (Object.hasOwn(options,old)) el.value = old;
}
function child(el,tag,text,cls){
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  el.append(node);
  return node;
}
function issue(el,code){
  el.hidden = !code;
  el.textContent = code ? t(code) : '';
}
function updateForm(){
  $('message').placeholder = t($('compose').elements.kind.value + 'Hint');
  $('count').textContent = $('message').value.length + ' / 800';
  issue($('formError'),error);
}
function localize(){
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = t('title') + ' · ' + t('brand');
  document.querySelectorAll('[data-i]').forEach(el=>{ el.textContent = t(el.dataset.i) });
  $('locale').lang = lang === 'en' ? 'zh-CN' : 'en';
  $('refresh').title = t('refresh');
  $('refresh').setAttribute('aria-label',t('refresh'));
  $('filters').setAttribute('aria-label',t('filters'));
  fillSelect($('palace'),names);
  fillSelect($('edition'),editions);
  $('game').href=$('back').href='../?lang='+lang;
  updateForm();
  render();
}

function render(){
  const rows=current.filter(item=>view==='all'||item.kind===view);
  $('list').replaceChildren();
  $('fallback').hidden=rows.length>0;
  $('refresh').disabled=status==='loading';
  $('retry').hidden=status!=='error';
  $('more').hidden=!more||status==='loading';
  $('emptyTitle').textContent=t(status==='loading'?'loading':status==='error'?'offline':view==='all'?'empty':view==='bug'?'noBugs':'noIdeas');
  $('emptyText').textContent=status==='error'?t('unavailable'):status==='loading'||more?'':t('emptyHint');
  $('live').textContent=rows.length&&status==='error'?t('unavailable'):'';
  for(const e of document.querySelectorAll('[data-filter]')) e.setAttribute('aria-pressed',String(view===e.dataset.filter));
  for(const p of rows){
    const article=child($('list'),'article'), header=child(article,'header');
    child(header,'strong',t(p.kind),p.kind);
    child(header,'span','#'+p.number+' · @'+p.user.login);
    child(header,'time',new Date(p.created_at).toLocaleDateString(lang==='zh'?'zh-CN':'en',{month:'short',day:'numeric',year:'numeric'}));
    const link=child(article,'a',p.title+' ↗','subject');
    link.href=root+'/'+p.number;link.target='_blank';link.rel='noopener noreferrer';
    const body=(p.body||'').trim().replace(/^### [^\n]*\n+/,'').split(/\n### /)[0].trim();
    if(body&&body!=='_No response_')child(article,'p',body.slice(0,350)+(body.length>350?'…':''));
  }
}
async function refresh(append=false){
  if($('refresh').dataset.busy)return;
  $('refresh').dataset.busy='1';status='loading';render();
  const target=append?page+1:1;
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),11000);
  try{
    const r=await fetch(endpoint+'?state=open&sort=created&direction=desc&per_page=100&page='+target,{credentials:'omit',signal:abort.signal,cache:'no-cache'});
    if(!r.ok)throw Error('Unavailable');
    const data=await r.json();
    if(!Array.isArray(data))throw Error('Unavailable');
    const all=new Map((append?current:[]).map(x=>[x.number,x]));
    for(const p of data){
      if(p.pull_request||!Number.isSafeInteger(p.number)||!p.user)continue;
      p.kind=p.labels?.some(l=>l.name==='bug')||/^\[(bug|问题)/i.test(p.title)||/^### What happened/i.test(p.body||'')?'bug':'idea';
      all.set(p.number,p);
    }
    current=Array.from(all.values());page=target;more=data.length===100;status='ok';
  }catch{status='error'}finally{clearTimeout(timer);delete $('refresh').dataset.busy;render()}
}
$('compose').addEventListener('submit',ev=>{
  ev.preventDefault();
  const body=$('message').value.trim(),bug=$('compose').elements.kind.value==='bug';
  if(!body){error='invalid';updateForm();$('message').focus();return}
  const q=new URLSearchParams();
  const place=local(names[$('palace').value]),ver=local(editions[$('edition').value]);
  const words=Array.from(body.replace(/\s+/g,' '));
  q.set('template',bug?'01-bug.yml':'02-feedback.yml');
  q.set('title','['+(bug?'Bug':'Idea')+' · '+place+'] '+words.slice(0,65).join('')+(words.length>65?'…':''));
  q.set(bug?'problem':'feedback',body);q.set('where',place);q.set('edition',ver);
  const to=root+'/new?'+q;
  if(to.length>7900){error='tooLong';updateForm();return}
  $('hint').hidden=false;away=true;window.open(to,'_blank','noopener,noreferrer');
});
$('compose').oninput=()=>{error='';$('hint').hidden=true;updateForm()};
$('locale').onclick=()=>{
  lang=lang==='zh'?'en':'zh';remember('language',lang);
  const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u);localize();
};
$('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){view=b.dataset.filter;render();$('list').scrollTop=0}};
$('refresh').onclick=$('retry').onclick=()=>refresh();
$('more').onclick=()=>refresh(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&away){away=false;refresh()}});
localize();
for(const [id,options] of [['palace',names],['edition',editions]])if(Object.hasOwn(options,params.get(id)))$(id).value=params.get(id);
refresh();
})();

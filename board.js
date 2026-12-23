'use strict';
(() => {
const endpoint = 'https://zodiac-sea-feedback.shadynova65536.chatgpt.site/api/feedback';
const $ = id => document.getElementById(id);
const prefix = 'zodiac-sea.board.v1.';
const params = new URLSearchParams(location.search);
const read = key => {try {return localStorage.getItem(prefix + key)} catch {return null}};
const remember = (key, value) => {
  try {localStorage.setItem(prefix + key, value);return read(key) === value} catch {return false}
};
const forget = key => {try {localStorage.removeItem(prefix + key)} catch {}};
let lang = (params.get('lang') || read('language')) === 'zh' ? 'zh' : 'en';
let view = 'all', status = 'loading', current = [], page = null;
let pending = null, busy = false, requestNo = 0, notice = '', error = '', dialogError = '';
const texts = {
  switch: ['中文', 'English'], brand: ['Zodiac Sea', '十二星宫'], title: ['Player Feedback', '玩家反馈'],
  jump: ['Read the board', '查看留言'], write: ['Leave feedback', '写下反馈'], type: ['Type','反馈类型'],
  idea: ['Idea','建议'], bug: ['Bug','问题'], palace: ['Palace','星宫'], version: ['Game version','游戏版本'],
  message: ['Message','留言内容'], ideaHint: ['What would make your next visit even better?', '你最喜欢哪个细节？还希望增加什么玩法？'],
  bugHint: ['What happened? What did you do just before it happened?', '遇到了什么问题？发生前你做了什么？'],
  privacy: ['Anyone can read your post. Leave out personal details.', '留言会公开显示，请勿填写个人信息。'],
  review: ['Review feedback','预览留言'], community: ['Community board','公开留言板'],
  all:['All','全部'], ideas:['Ideas','建议'], bugs:['Bugs','问题'], filters:['Filter messages','筛选留言'],
  refresh:['Refresh','刷新留言'], retry:['Try again','重新加载'], more:['Older messages','查看更多留言'],
  empty:['No messages yet','还没有留言'], emptyHint:['Be the first to share your thoughts.','来分享你在十二星宫的体验吧。'],
  noIdeas:['No ideas yet','还没有建议'],noBugs:['No bugs reported','还没有问题报告'],
  account:['No sign-in needed','无需登录即可留言'],
  loading:['Loading messages…','正在读取留言…'], offline:['Can’t load messages','暂时无法读取留言'],
  reconnect:['Check your connection and try again.','请检查网络连接后再试。'],
  reviewTitle:['Ready to post?','确认发布这条留言？'], post:['Post publicly','公开发布'],
  publishing:['Posting…','正在发布…'],back:['Edit','继续编辑'],cancel:['Cancel','取消'],
  confirm:['Your message will be public. You can withdraw it in this browser as long as you keep this site’s data.','留言会对所有人公开。请保留本浏览器的站点数据，之后可以在这里撤回自己的留言。'],
  published:['Your feedback is now public.','你的留言已公开发布。'], own:['Your post','我的留言'],
  edited:['Edited by the developer','开发者已编辑'], reply:['Developer reply','开发者回复'],
  withdraw:['Withdraw','撤回'],withdrawing:['Withdrawing…','正在撤回…'], removeTitle:['Withdraw this post?','撤回这条留言？'],
  remove:['This will remove your message and any developer reply from the public board. You can’t undo this.','留言和开发者回复会一起从公开留言板移除，撤回后无法恢复。'],
  gone:['Your post was withdrawn.','已撤回你的留言。'], missing:['This post is no longer available. Refresh the board.','留言已不存在或撤回凭证不匹配，请刷新留言板。'],
  invalid:['Enter a message of up to 800 characters.','请输入有效内容，最多 800 个字符。'],
  slow:['Please wait a moment before posting again.','请稍候再发布新留言。'],
  duplicate:['This message was posted recently. Refresh to see it.','近期已有相同的留言，请刷新查看。'],
  contact:['Please remove links and email addresses before posting.','请移除链接和电子邮箱后再发布。'],
  storage:['Please allow site storage before posting so you can withdraw your message.','请允许浏览器保存本站数据，以便你撤回自己的留言。'],
  unavailable:['Connection interrupted. Please retry to confirm.','连接中断，请重试确认结果。'],
  unavailableRead:['Couldn’t refresh. Your last view is still here.','刷新失败，仍显示之前的留言。'],
  unavailableWrite:['Your post is public, but this browser could not save withdrawal access. Please contact the developer.','留言已发布，但浏览器无法保存撤回凭证。请联系开发者。']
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
const tags = p => [p.palace === 'all' ? null : local(names[p.palace] || names.all),
  p.edition === 'any' ? null : local(editions[p.edition] || editions.any)].filter(Boolean);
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
  updateForm();
  render();
}
function makePost(p){
  const el = document.createElement('article');
  const header = child(el,'header');
  child(header,'strong',t(p.kind),p.kind);
  const details = tags(p);
  if (details.length) child(header,'span',details.join(' · '),'tags');
  const date = new Date(p.posted);
  const time = child(header,'time',date.toLocaleString(lang === 'zh' ? 'zh-CN':'en-US',
    {month:'short',day:'numeric',year:date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,hour:'2-digit',minute:'2-digit'}));
  time.dateTime = date.toISOString();
  time.title = date.toLocaleString();
  child(el,'p',p.message).dir = 'auto';
  if (p.reply) {
    const reply = child(el,'aside');
    child(reply,'b',t('reply'));
    child(reply,'p',p.reply).dir = 'auto';
  }
  const key = read('post.'+p.id);
  if (p.edited || key) {
    const footer = child(el,'footer');
    if (key) child(footer,'span',t('own'));
    if (p.edited) child(footer,'span',t('edited'));
    if (key) {
      const remove = child(footer,'button',t('withdraw'));
      remove.type = 'button';
      remove.addEventListener('click',()=>confirmPost(p,{action:'withdraw',id:p.id,key}));
    }
  }
  return el;
}
function render(){
  for (const b of $('filters').querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.filter === view));
  $('live').textContent = notice ? t(notice) : '';
  $('live').classList.toggle('error',notice.startsWith('unavailable') || notice === 'missing');
  $('refresh').disabled = status === 'loading';
  $('fallback').hidden = !!current.length;
  $('list').replaceChildren(...current.map(makePost));
  $('list').setAttribute('aria-busy',String(status === 'loading'));
  if (!current.length){
    const title = status === 'error' ? 'offline' : status === 'loading' ? 'loading' :
      ({all:'empty',idea:'noIdeas',bug:'noBugs'})[view];
    $('emptyTitle').textContent = t(title);
    $('emptyText').textContent = status === 'error' ? t('reconnect') : status === 'loading' ? '' : t('emptyHint');
    $('retry').hidden = status !== 'error';
  }
  $('more').hidden = !page;
  $('more').disabled = status === 'loading';
}
async function request({query='',data}={}){
  const controller = new AbortController();
  const stop = setTimeout(()=>controller.abort(),18000);
  try {
    const opts = {signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'};
    if (data) {
      opts.method = 'POST';
      opts.headers = {'Content-Type':'text/plain;charset=UTF-8'};
      opts.body = JSON.stringify(data);
    }
    const response = await fetch(endpoint+query,opts);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'unavailable');
    return result;
  }finally {clearTimeout(stop)}
}
async function load(kind = view, older = false, keepNotice = false){
  const n = ++requestNo;
  if (kind !== view){current=[];page=null;view=kind}
  if (!keepNotice) notice = '';
  const before = older && page;
  const scroll = $('list').scrollTop;
  status = 'loading';
  render();
  try {
    const data = await request({query:'?kind='+view+(before?'&before='+page:'')});
    if (n !== requestNo) return;
    if (!Array.isArray(data.posts)) throw new Error();
    current = before ? current.concat(data.posts) : data.posts;
    page = data.next;
    status = 'ready';
    render();
    $('list').scrollTop = before ? scroll : 0;
  }catch{
    if (n !== requestNo) return;
    status='error';
    if (current.length && !notice) notice='unavailableRead';
    render();
  }
}
function confirmPost(post,data){
  pending = data;
  const remove = data.action === 'withdraw';
  $('confirmTitle').textContent = t(remove ? 'removeTitle' : 'reviewTitle');
  $('confirmTags').textContent = [t(post.kind),...tags(post)].join(' · ');
  $('preview').textContent = post.message;
  $('preview').dir = 'auto';
  $('notice').textContent = t(remove ? 'remove' : 'confirm');
  $('cancel').textContent = t(remove ? 'cancel' : 'back');
  $('commit').classList.toggle('remove',remove);
  $('commit').textContent = t(remove ? 'withdraw' : 'post');
  issue($('dialogError'),'');
  $('confirm').showModal();
  $('cancel').focus({preventScroll:true});
}
let staged = null;
async function review(event){
  event.preventDefault();
  const form = new FormData(event.target);
  const item = {kind:form.get('kind'),palace:form.get('palace'),edition:form.get('edition'),
    message:form.get('message').trim(),website:form.get('website')};
  if (!item.message || item.website) {error='invalid';updateForm();return}
  if (!window.crypto?.randomUUID || !remember('available','1')) {error='storage';updateForm();return}
  forget('available');
  if (!staged || Object.keys(item).some(k=>item[k] !== staged[k])) {
    staged = {...item,action:'publish',public:true,request:crypto.randomUUID(),key:crypto.randomUUID()};
  }
  confirmPost(staged,staged);
}
async function commit(){
  if (!pending || busy) return;
  const data = pending;
  const remove = data.action === 'withdraw';
  busy = $('commit').disabled = $('cancel').disabled = true;
  $('commit').textContent=t(remove?'withdrawing':'publishing');
  issue($('dialogError'),'');
  try {
    const result = await request({data});
    if (remove) {
      if (!result.removed) throw new Error();
      forget('post.'+data.id);
      current = current.filter(p=>p.id !== data.id);
      notice = 'gone';
    } else {
      if (!Number.isSafeInteger(result.post?.id)) throw new Error();
      notice = remember('post.'+result.post.id,data.key) ? 'published' : 'unavailableWrite';
      if (view !== result.post.kind) view = 'all';
      current = [result.post,...current.filter(p=>p.id !== result.post.id)];
      $('message').value = '';
      staged = null;
      error = '';
      updateForm();
    }
    $('confirm').close();
    pending = null;
    requestNo++;
    status = 'ready';
    render();
    if (!remove) $('list').scrollTop = 0;
    $('community').focus({preventScroll:true});
    if (window.matchMedia('(max-width:820px)').matches) $('community').scrollIntoView({block:'start'});
    if (!remove || (!current.length && page)) void load(view,false,true);
  } catch(e) {
    const reason = ['invalid','slow','contact','duplicate','missing'].includes(e.message) ? e.message : 'unavailable';
    if (remove && reason === 'missing'){
      $('confirm').close();
      notice='missing';
      void load(view,false,true);
    } else issue($('dialogError'),reason);
  } finally {
    busy = $('commit').disabled = $('cancel').disabled = false;
    $('commit').textContent=t(remove?'withdraw':'post');
  }
}
$('compose').addEventListener('submit',review);
$('compose').addEventListener('input',()=>{error='';updateForm()});
$('commit').addEventListener('click',commit);
$('confirm').addEventListener('cancel',e=>{if (busy) e.preventDefault()});
$('cancel').addEventListener('click',()=>{if (!busy) $('confirm').close()});
$('confirm').addEventListener('close',()=>{pending=null});
$('locale').addEventListener('click',()=>{
  lang = lang === 'zh' ? 'en' : 'zh';
  remember('language',lang);
  try {const url = new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url)}catch{}
  localize();
});
$('refresh').addEventListener('click',()=>load());
$('retry').addEventListener('click',()=>load());
$('more').addEventListener('click',()=>load(view,true));
$('filters').addEventListener('click',e=>{
  const b = e.target.closest('button');
  if (b && b.dataset.filter !== view) void load(b.dataset.filter);
});
window.addEventListener('online',()=>{if (status === 'error') void load()});
window.addEventListener('pageshow',e=>{if(e.persisted && !busy) void load()});
window.addEventListener('storage',e=>{
  if (!e.key || e.key.startsWith(prefix+'post.')) {
    if (!busy && !$('confirm').open) void load();
  }
});
localize();
if (Object.hasOwn(names,params.get('palace'))) $('palace').value = params.get('palace');
if (Object.hasOwn(editions,params.get('edition'))) $('edition').value = params.get('edition');
void load();
})();
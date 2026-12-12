'use strict';
const drawer=document.querySelector('#drawer'),openDrawer=document.querySelector('#openDrawer');
function setDrawer(open){drawer.classList.toggle('open',open);drawer.setAttribute('aria-hidden',String(!open));openDrawer.setAttribute('aria-expanded',String(open));if(open)drawer.querySelector('.drawer-close').focus();else openDrawer.focus()}
openDrawer.addEventListener('click',()=>setDrawer(true));document.querySelectorAll('[data-close-drawer]').forEach(el=>el.addEventListener('click',()=>setDrawer(false)));document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawer.classList.contains('open'))setDrawer(false)});
const switcher=document.querySelector('#darkMode');function applyTheme(dark){document.body.dataset.theme=dark?'dark':'light';switcher.classList.toggle('on',dark);switcher.setAttribute('aria-checked',String(dark))}try{applyTheme(localStorage.getItem('mfs-freelance-dashboard-theme')==='dark')}catch{applyTheme(false)}switcher.addEventListener('click',()=>{const next=document.body.dataset.theme!=='dark';applyTheme(next);try{localStorage.setItem('mfs-freelance-dashboard-theme',next?'dark':'light')}catch{}});
const labels={deposit:'ব্যালেন্স যোগ করুন',withdraw:'উইথড্র',gateway:'গেটওয়ে',vip:'ভিআইপি',transactions:'লেনদেন',insight:'ইনসাইট',leaderboard:'লিডারবোর্ড',account:'অ্যাকাউন্ট',support:'সাপোর্ট',settings:'সেটিংস',language:'ভাষা',referrals:'ইউজার',statement:'স্টেটমেন্ট',notifications:'নোটিফিকেশন',kyc:'কেওয়াইসি',rules:'রুলস'};
const params=new URLSearchParams(location.search),query=params.get('view');
if(query&&Object.hasOwn(labels,query)){
  const page=document.querySelector('#page');
  if(Object.hasOwn(views,query)){
    page.innerHTML=views[query]();
    setupDemoPage(page,query);
  } else {
    page.innerHTML=title(labels[query],true)+'<div class="card demo-placeholder"><div class="demo-icon">◇</div><h2>এই পেজটির বিস্তারিত এখনো পাওয়া যায়নি</h2><p>মূল পেজের সোর্স বা স্ক্রিনশট পাওয়া গেলে এখানে সেটি যুক্ত করা যাবে। এটি ডেমো—কোনো অ্যাকাউন্ট বা আর্থিক কার্যক্রম সংযুক্ত নয়।</p><a class="btn" href="/dashboard.php">ড্যাশবোর্ডে ফিরে যান</a></div>';
  }
  const active=query==='settings'||query==='notifications'?'account':query;
  document.querySelectorAll('[data-nav],[data-bottom]').forEach(a=>a.classList.toggle('on',a.dataset.nav===query||a.dataset.bottom===active));
  document.title=labels[query]+' — MFS Freelance demo';
}
function setupDemoPage(page,view){
  page.querySelectorAll('.demo-method').forEach(button=>button.addEventListener('click',()=>{button.closest('.method-group').querySelectorAll('.demo-method').forEach(b=>{b.classList.remove('sel');b.setAttribute('aria-pressed','false')});button.classList.add('sel');button.setAttribute('aria-pressed','true')}));
  const amount=page.querySelector('#demoAmount');page.querySelectorAll('[data-amount]').forEach(button=>button.addEventListener('click',()=>{amount.value=button.dataset.amount;page.querySelectorAll('[data-amount]').forEach(x=>x.classList.toggle('sel',x===button));}));
  const next=page.querySelector('#demoNext');if(next)next.addEventListener('click',()=>{const n=Number(amount.value.replace(/,/g,''));const error=page.querySelector('#amountError');if(!Number.isFinite(n)||n<500||n>100000){error.textContent='৫০০ থেকে ১,০০,০০০ টাকার মধ্যে ডেমো পরিমাণ লিখুন।';amount.focus();return}error.textContent='';const step=page.querySelector('#stepTwo');step.hidden=false;step.scrollIntoView({behavior:'smooth',block:'start'})});
  const tabs=page.querySelectorAll('[data-filter]');const hash=location.hash.slice(1);const chosen=['all','deposit','withdraw','commission'].includes(hash)?hash:'all';tabs.forEach(a=>{a.classList.toggle('on',a.dataset.filter===chosen);a.addEventListener('click',()=>tabs.forEach(x=>x.classList.toggle('on',x===a)))});
  const modal=page.querySelector('#accountModal'),add=page.querySelector('#addAccount');if(add){function closeModal(){modal.classList.remove('open');add.focus()}add.addEventListener('click',()=>{modal.classList.add('open');page.querySelector('#closeAccount').focus()});page.querySelector('#closeAccount').addEventListener('click',closeModal);modal.addEventListener('click',e=>{if(e.target===modal)closeModal()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal.classList.contains('open'))closeModal()})}
  const accountDark=page.querySelector('#accountDark');if(accountDark)accountDark.addEventListener('click',()=>switcher.click());
  const pref=page.querySelector('#prefDark');if(pref){pref.checked=document.body.dataset.theme==='dark';pref.addEventListener('change',()=>switcher.click());switcher.addEventListener('click',()=>{pref.checked=document.body.dataset.theme==='dark'})}
  const read=page.querySelector('#readDemo');if(read)read.addEventListener('click',()=>{page.querySelector('#demoNotif').style.borderLeft='none';page.querySelector('#notifCount').textContent='0 অপঠিত ডেমো নোটিফিকেশন';read.disabled=true;read.textContent='পড়া হয়েছে · ডেমো'});
}
(async()=>{try{const cfg=await fetch('/api/user/config',{cache:'no-store'});if(!cfg.ok||!(await cfg.json()).enabled)return;const r=await fetch('/api/user/session',{cache:'no-store'});if(!r.ok)return;const session=await r.json(),name=session.user.name;document.querySelector('.b-hello').textContent='হ্যালো, '+name;document.querySelector('.du-info b').textContent=name;document.querySelector('.du-info span').textContent=session.user.username;document.querySelector('.demo-strip').textContent='STAGING ACCOUNT · নিচের ওয়ালেট ও লেনদেন নমুনা; বাস্তব অর্থ ব্যবহার করবেন না';const action=document.querySelector('.d-logout');action.href='#';action.querySelector('.di-label').textContent='স্টেজিং লগআউট';action.addEventListener('click',async e=>{e.preventDefault();try{const out=await fetch('/api/user/logout',{method:'POST',headers:{'X-CSRF-Token':session.csrf}});if(!out.ok)throw Error();location.href='/login.php'}catch{alert('লগআউট করা যায়নি; আবার চেষ্টা করুন।')}})}catch{}})();

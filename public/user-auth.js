'use strict';
(async()=>{
 const form=document.querySelector('[data-user-auth]'),note=document.querySelector('.demo-note'),foot=document.querySelector('.auth-foot');if(!form)return;
 form.addEventListener('submit',e=>e.preventDefault());
 let config;try{const response=await fetch('/api/user/config',{cache:'no-store'});config=await response.json()}catch{return}
 if(!config.enabled)return;
 note.textContent='শুধু staging পরীক্ষা। কৃত্রিম তথ্য ব্যবহার করুন—এটি production নয়।';foot.textContent='STAGING ACCOUNT · কোনো পেমেন্ট সংযুক্ত নয়';
 form.querySelectorAll('input,button').forEach(el=>el.disabled=false);
 form.querySelectorAll('input').forEach(input=>{input.required=true;if(input.type==='password'){input.minLength=12;input.maxLength=128}});
 form.querySelectorAll('.input-eye').forEach(button=>button.addEventListener('click',()=>{let input=button.parentElement.querySelector('input');input.type=input.type==='password'?'text':'password'}));
 const message=document.createElement('p');message.setAttribute('role','alert');message.style.cssText='color:#d1365e;font-size:.82rem';form.append(message);
 const submit=form.querySelector('[type=submit]');let pending=false;
 form.addEventListener('submit',async()=>{if(pending)return;pending=true;submit.disabled=true;message.textContent='';const f=new FormData(form),body=Object.fromEntries(f.entries());try{const response=await fetch('/api/user/'+(form.dataset.userAuth==='register'?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw new Error(result.error||'অনুরোধটি সম্পন্ন হয়নি।');location.href='/dashboard.php'}catch(e){message.textContent=e.message||'সংযোগ করা যায়নি।'}finally{pending=false;submit.disabled=false}});
})();

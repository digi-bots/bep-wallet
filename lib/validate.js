'use strict';
function cleanContent(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('Invalid data');const out={};
 for(const k of ['heroTitle','heroDescription','ctaTitle','ctaDescription','footerDescription']){if(typeof input[k]!=='string'||input[k].length>1000)throw new Error('Invalid field '+k);out[k]=input[k].trim()}
 for(const k of ['services','partners']){if(!Array.isArray(input[k])||input[k].length>100)throw new Error('Invalid '+k);out[k]=input[k].map(x=>{if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.length>100)throw new Error('Invalid item name');const o={name:x.name.trim(),image:typeof x.image==='string'?x.image.trim():'',color:typeof x.color==='string'?x.color:'#7c3aed'};if(o.image&&(!/^(uploads|assets)\/[a-zA-Z0-9_./-]+\.(png|jpe?g|webp|svg)$/i.test(o.image)||o.image.includes('..')))throw new Error('Invalid local image path');if(!/^#[0-9a-fA-F]{6}$/.test(o.color))throw new Error('Invalid color');if(k==='services'){o.description=typeof x.description==='string'?x.description.slice(0,200):'';o.icon=/^fa-[a-z0-9-]+$/.test(x.icon||'')?x.icon:'fa-circle'}return o})}return out;
}
module.exports={cleanContent};

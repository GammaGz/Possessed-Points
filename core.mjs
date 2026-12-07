export const DEFAULT = {
 version:1, pointId:1, mode:'entity', entity:'minecraft:cow', itemModel:'possessed:point', skin:'Notch', skinModel:'classic', scale:1,
 width:.94,height:1.44,eye:1.2,multi:false,storageMove:false,storage:{dim:'minecraft:overworld',x:0,y:67,z:0},
 body:{mode:'relative',dim:'minecraft:overworld',x:0,y:3,z:0},
 parts:[{name:'Body',from:[4,0,5],to:[12,18,11],color:'#805be8'},{name:'Head',from:[3,18,3],to:[13,28,13],color:'#b6f1dc'}]
};
export const clone=x=>JSON.parse(JSON.stringify(x));
const ns=/^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
function number(n,min,max,name,integer=false){if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(`${name} must be ${integer?'an integer ':''}between ${min} and ${max}.`)}
export function profile(input,model='classic'){
 const s=input.trim();if(/^[a-zA-Z0-9_]{1,16}$/.test(s))return {name:s};
 if(/^[0-9a-f]{32}$/i.test(s)||/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(s)){const h=s.replaceAll('-','');return {id:[0,8,16,24].map(i=>parseInt(h.slice(i,i+8),16)|0)}}
 let u;try{u=new URL(s)}catch{throw Error('Use a Minecraft username, UUID, or textures.minecraft.net/texture/… URL.')}
 if(u.protocol!=='https:'||u.hostname!=='textures.minecraft.net'||!/^\/texture\/[a-f0-9]{32,64}$/i.test(u.pathname)||u.search||u.hash)throw Error('Skin URLs must be HTTPS texture URLs from textures.minecraft.net. A skin-gallery page is not a texture.');
 const value=JSON.stringify({textures:{SKIN:{url:u.href,...(model==='slim'?{metadata:{model:'slim'}}:{})}}});
 return {properties:[{name:'textures',value:btoa(value)}]};
}
export function validate(p,catalog){
 if(!p||p.version!==1)throw Error('This is not a supported Point Studio project.');
 number(p.pointId,1,2147483647,'Point ID',true);number(p.scale,.1,4,'Scale');number(p.width,.1,64,'Hitbox width');number(p.height,.1,64,'Hitbox height');number(p.eye,0,64,'Eye height');
 if(!['entity','skin','item','custom'].includes(p.mode))throw Error('Choose an appearance type.');
 if(p.mode==='entity'&&!catalog.some(x=>x.id===p.entity))throw Error('Choose a supported Minecraft entity.');
 if(p.mode==='item'&&!ns.test(p.itemModel))throw Error('Item model IDs use namespace:path.');
 if(p.mode==='skin')profile(p.skin,p.skinModel);
 if(typeof p.multi!=='boolean'||typeof p.storageMove!=='boolean')throw Error('Travel and relocation settings must be on or off.');
 for(const [name,v]of [['Point chest',p.storage],['Body storage',p.body]]){
  if(!v||!['minecraft:overworld','minecraft:the_nether','minecraft:the_end'].includes(v.dim))throw Error(`${name}: choose a Minecraft dimension.`);
  number(v.x,-29999982,29999982,name+' X',true);number(v.z,-29999982,29999982,name+' Z',true);
  const rel=name==='Body storage'&&v.mode==='relative';number(v.y,rel?-29999982:v.dim==='minecraft:overworld'?-64:0,rel?29999982:v.dim==='minecraft:overworld'?317:253,name+' Y',true);
 }
 if(!['relative','absolute'].includes(p.body.mode))throw Error('Choose relative or absolute body storage.');
 if(!Array.isArray(p.parts)||p.parts.length<1||p.parts.length>64)throw Error('Custom models need 1–64 cuboids.');
 for(const part of p.parts){
  if(!Array.isArray(part.from)||!Array.isArray(part.to)||part.from.length!==3||part.to.length!==3)throw Error('Each cuboid needs three coordinates.');
  for(let i=0;i<3;i++){number(part.from[i],-16,32,'Cuboid start');number(part.to[i],-16,32,'Cuboid end');if(part.to[i]<=part.from[i])throw Error('Cuboid size must be positive.');}
  if(!/^#[0-9a-f]{6}$/i.test(part.color))throw Error('Choose a valid cuboid color.');
  if(typeof part.name!=='string'||part.name.length>60)throw Error('Cuboid names must be at most 60 characters.');
 }
 return p;
}
export function commands(p,catalog){
 validate(p,catalog);let out=["tag @s add pp.editor",`function possessed:select_id {id:${p.pointId}}`];
 const appearance=p.mode==='entity'?`set_entity {entity:${JSON.stringify(p.entity)},scale:${p.scale}}`:p.mode==='skin'?`set_skin {profile:${JSON.stringify(profile(p.skin,p.skinModel))},scale:${p.scale}}`:`set_model {model:${JSON.stringify(p.mode==='custom'?'possessed_custom:point':p.itemModel)},scale:${p.scale}}`;
 out.push('function possessed:'+appearance,`function possessed:set_hitbox {width:${p.width},height:${p.height},eye:${p.eye}}`,`function possessed:set_multi {enabled:${p.multi?1:0}}`,`function possessed:set_body_storage ${JSON.stringify(p.body)}`);
 if(p.storageMove)out.push(`function possessed:move_storage ${JSON.stringify(p.storage)}`);
 return out;
}
export function modelJSON(parts){return {ambientocclusion:false,textures:{all:'possessed_custom:point'},display:{fixed:{translation:[0,8,0]}},elements:parts.map((p,i)=>({from:p.from,to:p.to,faces:Object.fromEntries(['north','south','east','west','up','down'].map(f=>[f,{texture:'#all',uv:[0,(i+.1)/parts.length*16,16,(i+.9)/parts.length*16]}]))}))}}

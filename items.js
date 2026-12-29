import { CH } from './characters.js';

export const SUITS=[0,0x8b3fd1,0xff7a1a,0x00b8a9],BOARDS=[0xff2e88,0x00e5ff,0xffc61a,0x7cff4d];
export const LIST={ch:CH.map((c,i)=>['c'+i,c[0].slice(c[0].indexOf(' ')+1),c[11]||0,i]),
 suit:[['s0','Original',0,0],['s1','Royal Purple',240,1],['s2','Sunset Orange',240,2],['s3','Ice Teal',360,3]],
 bd:[['b0','Berry Glide',0,0],['b1','Neon Frost',300,1],['b2','Gold Sleigh',600,2],['b3','Lime Comet',450,3]],
 upg:[['r1','Rocket +3s',600,1,'🚀'],['r2','Rocket +6s',1200,2,'🔥'],['bp','Board x3',180,3,'📦']]};
export const RIDES=[['rk','Rocket',0,0,'🚀','Flying power-up · default'],['ct','Reindeer Cart',0,1,'🦌','Flies instead of the Rocket'],['ft','On Foot',0,0,'🏃','Run on your own · default'],['cr','Christmas Car',0,1,'🚗','Drive it in every run']];
LIST.rd=RIDES;
export const WEPS=[['🤜','Fists',0,5],['🔪','Knife',450,9],['⚔️','Sword',2100,14],['🔥','Fire Sword',3600,21],['🏹','Bow & Arrows',1200,12]];
export const CONS=[['fb','☄️','Fireball',450],['ice','❄️','Ice Freeze',900],['thd','⚡','Thunder',1350],['met','🌠','Meteor Shower',1800],['heal','❤️','Heal Potion',300]];
export const FI=[...WEPS.map((w,i)=>['w'+i,w[1],w[2],'w',i,w[0]]),...CONS.map(c=>[c[0],c[2],c[3],'c',c[0],c[1]])];
LIST.fi=FI;

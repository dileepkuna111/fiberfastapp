const validText=(v,max,min=1)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max;
const validEmail=v=>validText(v,254)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const validPassword=v=>typeof v==='string'&&v.length>=12&&Buffer.byteLength(v)<=72;
module.exports={validText,validEmail,validPassword};

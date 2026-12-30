export const specs={
 core20:[20,10,38139512,'cfd7490764a6909e1b4a0ef2fae7a3ff770d356686a7191a7a64334e7169ebe7'],
 core13:[13,12,38128556,'768467f64fb87ade4c72151dd922ac2be8afdbd80f7b75fa126cc78ffdbeed60']
}
export async function assemble([,,size,sha],read){
 const bytes=new Uint8Array(size)
 for(let pos=0;pos<size;pos+=16000000){
   const chunk=await read('./ai/'+sha.slice(0,12)+'-'+pos/16000000+'.bin')
   if(chunk.length!==Math.min(16000000,size-pos))throw Error('Incomplete model')
   bytes.set(chunk,pos)
 }
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==sha)throw Error('Wrong model')
 return bytes
}

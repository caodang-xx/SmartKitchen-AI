import { infer } from './scan51.js'
self.onmessage = async ({data:{blob,version}}) => {
  try {
    const hits=await infer(blob,()=>self.postMessage({ready:true}),undefined,version)
    self.postMessage({hits})
  } catch(e) { self.postMessage({error:e.message}) }
}

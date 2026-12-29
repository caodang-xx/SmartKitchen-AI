import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
const data=readFileSync(process.argv[2])
if(createHash('sha256').update(data).digest('hex')!=='6807ab13b77359bcf988022a4dcc4f81a163dd95ba48126341724f8ca7ae47d7') throw Error('Unexpected export')
mkdirSync('dist/ai',{recursive:true})
const chunk=16000000
for(let i=0;i*chunk<data.length;i++) writeFileSync('dist/ai/deep-6807ab13-'+i+'.bin',data.subarray(i*chunk,(i+1)*chunk))

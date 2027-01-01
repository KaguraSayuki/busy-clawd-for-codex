const {execFile,spawn}=require('node:child_process')
const {statSync}=require('node:fs')
const {join}=require('node:path')
const {createInterface}=require('node:readline')
const {promisify}=require('node:util')

// Windows 10/11 include the .NET Framework compiler and UI Automation.
// Build locally on first use, without downloading an SDK or running a shell.
async function build(dir){
  const source=join(__dirname,'ComposerProbe.cs')
  const binary=join(dir,'ComposerProbe.exe')
  const cached=statSync(binary,{throwIfNoEntry:false})
  if(cached && cached.mtimeMs>=statSync(source).mtimeMs)return binary
  const dotnet=join(process.env.SystemRoot,'Microsoft.NET')
  const framework=statSync(join(dotnet,'Framework64'),{throwIfNoEntry:false})?'Framework64':'Framework'
  const net=join(dotnet,framework,'v4.0.30319')
  const refs=['UIAutomationClient','UIAutomationTypes','WindowsBase'].map(name=>'/r:'+join(net,'WPF',name+'.dll'))
  await promisify(execFile)(join(net,'csc.exe'),[
    '/nologo','/optimize+','/r:System.Web.Extensions.dll',...refs,'/out:'+binary,source
  ],{windowsHide:true,timeout:15000})
  return binary
}

module.exports=function probe(dir){
  let child, pending, timer, starting=false, next=0, closed=false
  function stop(){
    clearTimeout(timer)
    pending=undefined
    if(child)child.kill()
    child=undefined
  }
  async function start(){
    starting=true
    try{
      const binary=await build(dir)
      if(closed)return
      const host=spawn(binary,[],{stdio:['pipe','pipe','ignore'],windowsHide:true})
      child=host
      const failed=()=>{
        if(child!==host)return
        stop()
        next=performance.now()+3000
      }
      host.once('error',failed)
      host.once('exit',failed)
      host.stdin.on('error',failed)
      createInterface({input:host.stdout}).on('line',line=>{
        if(host!==child || !pending)return
        clearTimeout(timer)
        const receive=pending
        pending=undefined
        let sample
        try{sample=JSON.parse(line)}catch{return failed()}
        receive(sample)
      })
    }catch(error){
      console.warn('Unable to start UI Automation:',error.message)
      next=performance.now()+60000
    }finally{starting=false}
  }
  return {
    read(target,receive){
      const now=performance.now()
      if(closed || starting || pending || now<next)return
      if(!child){void start();return}
      next=now+95
      pending=receive
      timer=setTimeout(()=>{stop();next=performance.now()+1500},3000)
      child.stdin.write(target.handle+' '+target.pid+'\n')
    },
    close(){closed=true;stop()}
  }
}

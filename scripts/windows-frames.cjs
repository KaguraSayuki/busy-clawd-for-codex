// Shared by the real Windows Electron check and the Chromium bridge check.
// Drive the shipped page synchronously so the checks don't depend on the
// display's frame rate, system motion setting or GPU.
const activity=require('../plugins/busy-clawd-for-codex/runtime/windows/activity.cjs')
const initial={act:'command',task:'command',persistent:true,computer:1,helpers:[],born:0,
  mcp:{id:1,state:'running',count:3}}
function verify(activity,initial){
  const check=(ok,why)=>{if(!ok)throw Error(why)}
  const canvas=document.getElementById('actor')
  const view={width:736,height:96,zoom:1.5,gap:176}
  function frame(count,signal){
    // Advance the renderer without sending another state snapshot.
    for(let i=0;i<count;i++)window.resizeCrew(view)
    const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    const colors=new Set()
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue
      const x=(i/4)%canvas.width
      check(Math.abs(x+.5-canvas.width/2)>=view.gap,'MCP overlaps the timer')
      colors.add((data[i]<<16)+(data[i+1]<<8)+data[i+2])
    }
    check(colors.has(0xd97757) && colors.has(0xbd97ed),'Missing Clawd or Persistent halo')
    for(const color of [0x49dfec,0x6ff394,0xff575e]){
      check(colors.has(color)===(signal===color),'Unexpected signal '+color.toString(16)+' (wanted '+signal.toString(16)+')')
    }
  }
  // This first call arrived through the real host before the test started.
  frame(75,0x49dfec)
  const feed=activity(window.updateDoing)
  feed.setVisible(true)
  feed.update(initial)
  feed.setVisible(false)
  frame(24,0)
  feed.setVisible(true)
  frame(45,0x49dfec)
  const result=(id,state)=>({...initial,mcp:{id,state,count:3}})
  feed.update(result(2,'completed'))
  frame(24,0x6ff394)
  feed.update(result(3,'failed'))
  frame(18,0xff575e)
  feed.setVisible(false)
  feed.update(result(4,'completed'))
  feed.setVisible(true)
  frame(24,0)

  window.showSettings(true)
  const find=(selector,name)=>[...document.querySelectorAll(selector)].find(el=>el.textContent===name)
  find('nav button','动作').click()
  const group=find('details summary','Clawd 的桌边动作').parentElement
  check(group.querySelectorAll('input:checked').length===26,'Missing gesture choices')
  const mcp=find('details label','MCP 接线员').querySelector('input')
  mcp.click()
  check(JSON.parse(localStorage.getItem('busy-clawd-for-codex')).choices['desk/mcp']===false,'MCP toggle was not saved')
  feed.update(result(5,'running'))
  frame(48,0)
  mcp.click()
  window.showSettings(false)
  feed.update(result(6,'running'))
  frame(48,0x49dfec)
  return true
}
const script='('+verify.toString()+')('+activity.toString()+','+JSON.stringify(initial)+')'
module.exports={initial,script}

// Run the same production main process, preload and IPC path as the tray
// app, scoped to a temporary profile. Nothing in the plugin loads this file.
if(process.versions.electron && process.type==='browser'){
  if(process.env.BUSY_CLAWD_FOR_CODEX_TEST!=='1' || !process.env.PLUGIN_DATA || !process.send)
    throw Error('Use scripts/windows-check.mjs')
  const {app}=require('electron')
  app.once('browser-window-created',(_,win)=>{
    // The parent only sends a snapshot after main.cjs reports ready.
    process.once('message',()=>setImmediate(async()=>{
      try{
        const frames=await win.webContents.executeJavaScript(script)
        process.send({frames},()=>app.quit())
      }catch(error){console.error(error);app.exit(1)}
    }))
  })
  require('../plugins/busy-clawd-for-codex/runtime/windows/main.cjs')
}

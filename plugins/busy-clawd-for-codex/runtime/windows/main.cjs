const {app,BrowserWindow,ipcMain,Menu,screen,Tray,nativeImage,dialog}=require('electron')
const {join}=require('node:path')
const {readFileSync,writeFileSync}=require('node:fs')
const {Attachment,preferences,zoomLevels}=require('./composer.cjs')
const activity=require('./activity.cjs')
const target=require('./target.cjs')
const probe=require('./probe.cjs')
const demo=process.argv.includes('--demo')
const test=process.env.BUSY_CLAWD_FOR_CODEX_TEST==='1'
const dir=join(test && process.env.PLUGIN_DATA ? process.env.PLUGIN_DATA : app.getPath('appData'),'Busy Clawd for Codex')
app.setPath('userData',dir)
if(!process.send || !app.requestSingleInstanceLock())app.exit()
process.on('disconnect',()=>app.quit())
const report=message=>{if(process.connected)process.send(message)}
let tray

async function start(){
  const win=new BrowserWindow({
    frame:false,transparent:true,show:false,focusable:false,skipTaskbar:true,
    alwaysOnTop:true,resizable:false,hasShadow:false,
    webPreferences:{preload:join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,
      backgroundThrottling:!test}
  })
  const web=win.webContents
  web.setWindowOpenHandler(()=>({action:'deny'}))
  web.on('will-navigate',event=>event.preventDefault())
  web.on('render-process-gone',()=>app.exit(1))
  const call=(name,...args)=>web.executeJavaScript('window.'+name+'('+args.map(x=>JSON.stringify(x)).join(',')+')')
  const feed=activity((state,hidden)=>call('updateDoing',state,hidden))
  const file=join(dir,'desktop.json')
  let prefs=preferences()
  try{prefs=preferences(JSON.parse(readFileSync(file,'utf8')))}catch{ /* First launch. */ }
  const attachment=new Attachment()
  const sensor=probe(dir)
  app.once('before-quit',()=>sensor.close())
  let settings=false, hits=[], ignored=false, menuOpen=false, counts=''
  let placement='', pinned=false, parallel=true, question=false, previous='', viewport
  function place(mode){
    if(placement!==mode){placement=mode;report({placement:mode})}
  }
  function ignore(value){
    if(ignored!==value){ignored=value;win.setIgnoreMouseEvents(value)}
  }
  function hide(){
    feed.setVisible(false)
    if(win.isVisible())win.hide()
    previous=''
    place('hidden')
  }
  function position(){
    if(settings || menuOpen || win.isDestroyed())return
    const now=performance.now()
    let scene
    if(test || demo){
      const area=test ? {x:0,y:0,width:900,height:600} : screen.getPrimaryDisplay().workArea
      const width=Math.min(736,area.width-24), height=64*prefs.zoom
      scene={bounds:{width,height,x:area.x+area.width-width-12,y:area.y+area.height-height-12},
        viewport:{width,height,gap:0,zoom:prefs.zoom},placement:test?'hidden':'estimated'}
    }else{
      const area=target()
      attachment.follow(area,question,now)
      if(!area)return hide()
      if(prefs.precise){
        const generation=attachment.generation
        sensor.read(area,sample=>attachment.accept(generation,sample,performance.now()))
      }
      const {x,y,width,height}=area
      scene=attachment.scene(screen.screenToDipRect(null,{x,y,width,height}),prefs,now)
      if(!scene)return hide()
    }
    const {bounds}=scene
    const key=JSON.stringify(scene.pixels??bounds)
    const changed=previous!==key
    if(changed)win.setBounds(bounds)
    const v=scene.viewport
    if(!viewport || v.width!==viewport.width || v.height!==viewport.height || v.gap!==viewport.gap || v.zoom!==viewport.zoom){
      hits=[]
      ignore(true)
      viewport=v
      call('resizeCrew',v)
    }
    if(!test && !win.isVisible())win.showInactive()
    // The isolated smoke test paints offscreen without showing a desktop window.
    feed.setVisible(test || win.isVisible())
    // showInactive reapplies Electron's rounded width on non-resizable HWNDs.
    // Correct fractional DPI after showing, not before.
    if(changed && scene.pixels)target.align(win,scene.pixels)
    previous=key
    place(scene.placement)
    const cursor=screen.getCursorScreenPoint()
    const x=cursor.x-bounds.x, y=cursor.y-bounds.y
    ignore(Math.abs(x-v.width/2)<v.gap/2 || !hits.some(([l,t,w,h])=>x>=l && x<l+w && y>=t && y<t+h))
  }
  function save(change){
    prefs=preferences({...prefs,...change})
    try{writeFileSync(file,JSON.stringify(prefs))}catch(error){console.warn('Cannot save desktop preferences:',error.message)}
    if('precise' in change)attachment.follow(undefined,question,performance.now())
    position()
  }
  function openSettings(){
    settings=true
    previous=''
    ignore(false)
    win.setFocusable(true)
    const box=screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).workArea
    const width=Math.min(660,box.width),height=Math.min(600,box.height)
    win.setBounds({x:box.x+Math.floor((box.width-width)/2),y:box.y+Math.floor((box.height-height)/2),width,height})
    call('showSettings',true)
    win.show()
    win.focus()
    place('settings')
  }
  function menu(){
    menuOpen=true
    const status={measured:'实时贴靠',holding:'保持上次实测位置',hidden:'已隐藏',settings:'设置',
      estimated:prefs.precise?'未找到输入框':'按窗口估算'}
    const toggle=(label,key)=>({label,type:'checkbox',checked:prefs[key],click:()=>save({[key]:!prefs[key]})})
    Menu.buildFromTemplate([
      {label:settings?'关闭设置':'设置…',click:()=>settings?call('showSettings',false):openSettings()},
      ...demo?[]:[
        {label:'每个并行对话一只主 Clawd',type:'checkbox',checked:parallel,click:()=>call('setParallel',!parallel)},
        {label:'锁定当前会话',type:'checkbox',checked:pinned,click:()=>{pinned=!pinned;report({pin:pinned})}},
        {type:'separator'},
        {label:'输入框上沿 · '+status[placement],enabled:false},
        toggle('实时跟随输入框','precise'),
        toggle('估算布局 · 右侧分栏','sidePanel'),
        toggle('估算布局 · 双排输入框','stacked')
      ],
      {type:'separator'},
      ...zoomLevels.map(zoom=>({label:'大小 '+zoom+'×',type:'radio',checked:prefs.zoom===zoom,click:()=>save({zoom})})),
      {type:'separator'},
      {label:'退出 Busy Clawd for Codex',click:()=>{report({quit:true});app.quit()}}
    ]).popup({callback:()=>{menuOpen=false;position()}})
  }
  web.on('context-menu',menu)
  ipcMain.on('crew',(event,msg)=>{
    if(event.sender!==web || !msg)return
    if(Array.isArray(msg.hits)){
      hits=msg.hits
      const next=[msg.helpers,msg.mains,msg.halos].join()
      if(next!==counts){
        counts=next
        report({helpers:msg.helpers,mains:msg.mains,halos:msg.halos})
      }
    }
    if(typeof msg.parallel==='boolean'){parallel=msg.parallel;report({parallel})}
    if(msg.settings===false){
      settings=false
      win.setFocusable(false)
      position()
    }
  })
  await win.loadFile(process.argv[2])
  if(!test){
    const icon=await web.executeJavaScript(`(async()=>{
      const image=document.querySelector('header img')
      await image.decode()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=32
      canvas.getContext('2d').drawImage(image,0,0,32,32)
      return canvas.toDataURL()
    })()`)
    tray=new Tray(nativeImage.createFromDataURL(icon))
    tray.setToolTip('Busy Clawd for Codex')
    tray.on('right-click',menu)
    tray.on('click',openSettings)
  }
  process.on('message',state=>{
    question=state.question===true
    feed.update(state)
  })
  position()
  const interval=setInterval(position,50)
  win.once('closed',()=>clearInterval(interval))
  report({ready:true})
}
app.whenReady().then(start).catch(error=>{
  console.error(error)
  if(!test)dialog.showErrorBox('Busy Clawd',error.message)
  app.exit(1)
})
app.on('window-all-closed',()=>app.quit())

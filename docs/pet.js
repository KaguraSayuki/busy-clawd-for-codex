(() => {
  const $=id=>document.getElementById(id)
  const source='https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/pets/'
  const styles=['clawd','classic','sprout','wizard','crown','headphones','santa','space']
  const states=['Idle','Running right','Running left','Waving','Jumping','Blocked','Waiting','Working','Reviewing']
  const frames=[6,8,8,4,5,8,6,6,6]
  const delays=[290,105,105,180,145,160,230,160,185]
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const gallery=[7,8,3,0,4,6,1,2,5]
  const title=slug=>slug[0].toUpperCase()+slug.slice(1)
  const options=[]
  let active,row=reduce.matches?0:7,frame=0,running=!reduce.matches,timeout,cycle=0
  function paint(canvas,source,row,frame){
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,192,208)
    if(source?.naturalWidth)ctx.drawImage(source,192*frame,208*row,192,208,0,0,192,208)
  }
  function refresh(){
    clearTimeout(timeout)
    $('play').firstElementChild.className=running?'pause':'resume'
    $('play').setAttribute('aria-label',(running?'Pause':'Play')+' animation')
    $('state').textContent=states[row]
    paint($('picture'),active.img,row,frame)
    if (!running||document.hidden) return
    timeout=setTimeout(()=>{
      frame=(frame+1)%frames[row]
      if(frame===0&&++cycle>=(row===7?4:row===0?2:3))return change(1)
      refresh()
    },delays[row])
  }
  function setRow(which){row=which;frame=0;cycle=0;refresh()}
  function change(by){setRow(gallery[(gallery.indexOf(row)+by+gallery.length)%gallery.length])}
  function select(option){
    active=option
    const {slug}=option
    const name='Busy Clawd for Codex'+(slug==='clawd'?'':' · '+title(slug))
    const asset=source+slug+'.webp'
    const id='busy-clawd-for-codex'+(slug==='clawd'?'':'-'+slug)
    for(const o of options)o.button.setAttribute('aria-pressed',String(o===option))
    $('install').href='codex://pets/install?name='+encodeURIComponent(name)+'&imageUrl='+encodeURIComponent(asset)+'&spriteVersionNumber=1&description='+encodeURIComponent(slug==='clawd'?'An orange pixel Clawd who types, waves and turns the pages of a little book.':'A blue pixel cloud that codes, checks its work and waves hello.')
    $('zip').href='pets/'+id+'.zip'
    $('zip').textContent='Download '+title(slug)+' (.zip)'
    $('request').textContent='Add '+name+' to my local Codex pet picker from '+source+id+'.zip. Copy only pet.json and spritesheet.webp into a new '+id+' folder under my Codex pets directory. Keep existing pets and settings unchanged.'
    $('pet-name').textContent=name
    $('pet-icon').src=slug==='clawd'?'clawd.png':'cloud.png'
    $('pet').setAttribute('aria-label','Say hello to '+title(slug))
    $('prompt').textContent='Use the Busy Clawd for Codex plugin to add the '+title(slug)+' pet.'
    $('how').hidden=true
    frame=0;cycle=0
    refresh()
  }
  for(const slug of styles){
    const button=document.createElement('button')
    button.className='look'
    const canvas=document.createElement('canvas')
    canvas.width=192;canvas.height=208
    const img=new Image()
    const option={slug,img,button}
    img.onload=()=>{paint(canvas,img,0,0);if(active===option)refresh()}
    img.onerror=()=>{if(active===option)$('how').textContent='Preview unavailable. Try reloading the page.'}
    img.src='pets/'+slug+'.webp'
    button.append(canvas,document.createTextNode(title(slug)))
    button.onclick=()=>{select(option);history.replaceState(null,'','#'+slug)}
    options.push(option)
    $('looks').append(button)
  }
  const initial=()=>{
    if(active&&location.hash==='#plugin'){
      history.replaceState({look:active.slug},'','#plugin')
      return
    }
    const look=location.hash==='#plugin'?history.state?.look:location.hash.slice(1)
    select(options.find(o=>o.slug===look)||options[0])
  }
  initial()
  window.addEventListener('hashchange',initial)
  $('back').onclick=()=>change(-1)
  $('forward').onclick=()=>change(1)
  $('play').onclick=()=>{running=!running;refresh()}
  $('pet').onclick=()=>setRow(3)
  // The only draft is the visible, fixed install request. Never take text
  // from query strings or hashes, and only open Codex after a user click.
  const draft='codex://new?prompt='+encodeURIComponent($('setup').textContent)
  for(const link of document.querySelectorAll('.open-crew')){
    link.href=draft
    link.onclick=()=>{
      const note='In Codex, review the draft and press Send. If nothing opened, copy the install prompt below.'
      $('crew-status').textContent=note
      $('how').hidden=link.closest('.plugin')!==null
      $('how').textContent=note
    }
  }
  $('install').onclick=()=>{
    $('how').hidden=false
    $('how').textContent='Confirm in the desktop app, then type /pet. If nothing opened, use the options below.'
  }
  for(const [button,source] of [['copy-setup','setup'],['copy-request','request'],['copy','commands'],['copy-prompt','prompt']]){
    const label=$(button).textContent
    $(button).onclick=async()=>{
      try{
        await navigator.clipboard.writeText($(source).textContent)
        $(button).textContent='Copied'
      }catch{
        window.getSelection().selectAllChildren($(source))
        $(button).textContent='Select & copy'
      }
      setTimeout(()=>$(button).textContent=label,1800)
    }
  }
  document.addEventListener('visibilitychange',refresh)
  reduce.addEventListener('change',()=>{running=!reduce.matches;setRow(running?7:0)})
})()

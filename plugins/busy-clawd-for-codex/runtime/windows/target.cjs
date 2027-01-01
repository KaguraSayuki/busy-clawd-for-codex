const koffi=require('koffi')
const user=koffi.load('user32.dll')
const kernel=koffi.load('kernel32.dll')
const foreground=user.func('void * __stdcall GetForegroundWindow()')
const getPid=user.func('uint32 __stdcall GetWindowThreadProcessId(void *, _Out_ uint32 *)')
const rect=user.func('bool __stdcall GetWindowRect(void *, _Out_ int32 *)')
const dpi=user.func('uint32 __stdcall GetDpiForWindow(void *)')
const minimized=user.func('bool __stdcall IsIconic(void *)')
const open=kernel.func('void * __stdcall OpenProcess(uint32, bool, uint32)')
const pathOf=kernel.func('bool __stdcall QueryFullProcessImageNameW(void *, uint32, _Out_ uint16 *, _Inout_ uint32 *)')
const close=kernel.func('bool __stdcall CloseHandle(void *)')

function matches(pid){
  const handle=open(0x1000,false,pid) // PROCESS_QUERY_LIMITED_INFORMATION
  if(!handle)return false
  try{
    const buffer=Buffer.alloc(65536), size=[32768]
    if(!pathOf(handle,0,buffer,size))return false
    const file=buffer.toString('utf16le',0,size[0]*2)
    return /\\Codex\.exe$/i.test(file) ||
      /\\OpenAI\.Codex_[^\\]+\\app\\ChatGPT\.exe$/i.test(file)
  }finally{close(handle)}
}

let last=0, accepted=false
module.exports=function target(){
  const hwnd=foreground(), pid=[0]
  if(!hwnd || minimized(hwnd) || !getPid(hwnd,pid))return
  if(last!==pid[0]){
    last=pid[0]
    accepted=matches(last)
  }
  const box=new Int32Array(4)
  if(!accepted || !rect(hwnd,box))return
  const [x,y,r,b]=box
  const scale=(dpi(hwnd)||96)/96
  if(r-x>380*scale && b-y>240*scale)return {
    x,y,width:r-x,height:b-y,handle:koffi.address(hwnd).toString(),pid:last,scale
  }
}

// Move only our own non-activating overlay. Preserve UIA's exact physical
// bottom and right edges, even at fractional display scaling.
const setPosition=user.func('bool __stdcall SetWindowPos(uintptr, uintptr, int, int, int, int, uint32)')
module.exports.align=function align(win,pixels){
  const handle=win.getNativeWindowHandle()
  const hwnd=handle.length===8 ? handle.readBigUInt64LE() : handle.readUInt32LE()
  const {x,y,width,height}=pixels
  return setPosition(hwnd,0,x,y,width,height,0x0004|0x0010|0x0200|0x0400)
}

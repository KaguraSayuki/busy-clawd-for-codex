const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('webkit',{
  messageHandlers:{busy:{postMessage:message=>ipcRenderer.send('crew',message)}}
})

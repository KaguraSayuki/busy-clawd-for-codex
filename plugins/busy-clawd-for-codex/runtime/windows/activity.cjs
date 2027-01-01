// The watcher only sends changed snapshots. Settle one-shots on hide and
// reapply the latest snapshot on return so ongoing calls can reconnect.
// The renderer retains the IDs of results it saw while hidden.
module.exports=function activity(send){
  let latest, visible=false
  return {
    update(state){
      latest=state
      send(state,!visible)
    },
    setVisible(value){
      if(visible===value)return
      visible=value
      if(latest)send(latest,!visible)
    }
  }
}

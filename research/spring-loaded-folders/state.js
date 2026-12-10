(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.SpringState=api;})(globalThis,()=>{
  const tree={root:['studio','reference','archive'],studio:['drafts','delivery'],drafts:['notes'],delivery:[],notes:[],reference:['images'],images:[],archive:[]};
  function create(notify,{after=setTimeout,cancel=clearTimeout}={}){
    let path=['root'],active=false,target=null,dest=null,serial=0,timer,phase='idle',delay=650;
    const snap=()=>({path:[...path],active,target,dest,phase,delay});
    const show=()=>notify(snap());
    function clear(){++serial;if(timer!=null)cancel(timer);timer=null;target=null;}
    function start(){clear();path=['root'];active=true;dest=null;phase='carrying';show();}
    function hover(id){
      if(!active || target===id) return;
      clear();phase='carrying';
      if(!tree[path.at(-1)].includes(id)){show();return;}
      target=id;phase='waiting';const lock=serial,owner=path.at(-1);
      timer=after(()=>{if(!active||lock!==serial||target!==id||path.at(-1)!==owner)return;clear();path.push(id);phase='opened';show();},delay);show();
    }
    function open(id){
      if(!active||!tree[path.at(-1)].includes(id))return;
      clear();path.push(id);phase='opened';show();
    }
    function back(index=path.length-2){
      if(!active||index<0||index>=path.length-1)return;
      clear();path=path.slice(0,index+1);phase='back';show();
    }
    function finish(id){
      if(!active)return;
      const current=path.at(-1);
      if(id!==current&&!tree[current].includes(id)){stop();return;}
      clear();dest=id===current?[...path]:[...path,id];active=false;phase='committed';show();
    }
    function stop(){if(!active)return;clear();active=false;path=['root'];phase='cancelled';show();}
    function reset(){clear();active=false;dest=null;path=['root'];phase='idle';show();}
    function setDelay(ms){if(![300,650,1100].includes(ms))return;clear();delay=ms;if(active)phase='carrying';show();}
    return {start,hover,open,back,finish,stop,reset,setDelay,snap,tree};
  }
  return {create};
});

function openComments(id){ currentCommentId=id; document.getElementById('commentSheet').classList.remove('hide'); loadComments(); }
function closeComments(){ document.getElementById('commentSheet').classList.add('hide'); currentCommentId=null; }
function loadComments(){ if(!db||!currentCommentId) return; db.collection(COMM).where('postId','==',currentCommentId).get().then(function(s){ var arr=[]; s.forEach(function(d){ arr.push(d.data()); }); arr.sort(function(a,b){ return (a.ts||0)-(b.ts||0); }); var h=''; if(!arr.length) h='<p style="color:#999;text-align:center">Әлі комментарий жоқ</p>'; arr.forEach(function(c){ h+='<div class="comment-row"><img src="'+av(c.from)+'" style="width:32px;height:32px;border-radius:50%"><div><b>'+c.from+'</b><p>'+(c.text||'')+'</p></div></div>'; }); document.getElementById('commentList').innerHTML=h; }); }
function addComment(){ var inp=document.getElementById('commentInput'); var v=inp.value.trim(); if(!v||!currentCommentId) return; inp.value=''; if(db) db.collection(COMM).add({postId:currentCommentId,from:myName,text:v,ts:Date.now()}).then(function(){ loadComments(); loadCommentCounts(); }); }
var commentCounts={};
var viewCounts={};
function loadCommentCounts(){ if(!db) return; db.collection(COMM).get().then(function(s){ var m={}; s.forEach(function(d){ var pid=d.data().postId; if(pid) m[pid]=(m[pid]||0)+1; }); commentCounts=m; render(); }); }
function addView(id){ if(!id||viewCounts[id]) return; viewCounts[id]=1; if(db) db.collection(COL).doc(id).update({views:firebase.firestore.FieldValue.increment(1)}).catch(function(){}); }
function score24(p){ var c=commentCounts[p.id]||0; var v=p.views||0; return v*1 + (p.likes||0)*3 + c*4; }
function getFeedPosts(){
  var now=Date.now();
  var dayAgo=now-24*60*60*1000;
  var last24=posts.filter(function(p){ return (p.ts||0)>=dayAgo; });
  var older=posts.filter(function(p){ return (p.ts||0)<dayAgo; });
  last24.sort(function(a,b){ return score24(b)-score24(a); });
  older.sort(function(a,b){ return score24(b)-score24(a); });
  var result=last24.concat(older);
  var fresh=posts.filter(function(p){ return (now-(p.ts||0))<3*3600000; }).sort(function(a,b){ return b.ts-a.ts; });
  fresh.forEach(function(fp,idx){
    var pos=Math.min(result.length-1, 2+idx*4);
    var oldIdx=result.indexOf(fp);
    if(oldIdx>pos){ result.splice(oldIdx,1); result.splice(pos,0,fp); }
  });
  return result;
}
function compressImage(dataUrl,cb){ var img=new Image(); img.onload=function(){ var c=document.createElement('canvas'); var max=900; var w=img.width,h=img.height; if(w>max){ h=h*max/w; w=max; } c.width=w; c.height=h; c.getContext('2d').drawImage(img,0,0,w,h); cb(c.toDataURL('image/jpeg',0.65)); }; img.src=dataUrl; }
function makeVideoThumb(dataUrl,cb){
  var v=document.createElement('video'); v.muted=true; v.playsInline=true; v.preload='auto'; v.src=dataUrl;
  var done=false;
  function snap(){ if(done) return; done=true; try{ var c=document.createElement('canvas'); var w=v.videoWidth||480, h=v.videoHeight||640; var maxW=480; if(w>maxW){ h=h*maxW/w; w=maxW; } c.width=w; c.height=h; c.getContext('2d').drawImage(v,0,0,w,h); cb(c.toDataURL('image/jpeg',0.7)); }catch(e){ cb(''); } }
  v.addEventListener('loadeddata',function(){ try{ v.currentTime=0.5; }catch(e){ snap(); } });
  v.addEventListener('seeked',snap);
  setTimeout(function(){ if(!done) snap(); },3000);
}
function splitChunks(str){ var out=[], size=400000; for(var i=0;i<str.length;i+=size) out.push(str.slice(i,i+size)); return out; }
function startListening(){ if(!db) return; db.collection(COL).onSnapshot(function(snap){ var tmp=[]; snap.forEach(function(doc){ if(deletedIds.indexOf(doc.id)>=0) return; var d=doc.data(); if(!d||!d.author) return; tmp.push({id:doc.id,author:d.author,text:d.text||'',type:d.type||'image',media:d.media||'',thumb:d.thumb||'',likes:d.likes||0,views:d.views||0,ts:d.ts||0,chunked:d.chunked||false}); }); tmp.sort(function(a,b){ return b.ts-a.ts; }); posts=tmp; render(); updateCounts(); loadChunked(); loadCommentCounts(); }); }
function loadChunked(){ posts.forEach(function(p){ if(p.chunked && !p.media && !chunkLoading[p.id]){ chunkLoading[p.id]=true; db.collection(CHUNK).where('postId','==',p.id).get().then(function(s){ if(!s.empty){ var parts=[]; s.forEach(function(doc){ parts[doc.data().idx]=doc.data().data; }); p.media=parts.join(''); } chunkLoading[p.id]=false; render(); }).catch(function(){ chunkLoading[p.id]=false; }); } }); }
function showApp(){ document.getElementById('loginPage').classList.add('hide'); document.getElementById('appPage').classList.remove('hide'); document.getElementById('profName').innerText=myName; document.getElementById('myId').innerText=myId; document.getElementById('myIdBox').innerText=myId; document.getElementById('myAvatar').src=myAvatar; document.getElementById('bioText').innerText=myBio; bet(1); render(); renderChatList(); updateCounts(); startListening(); loadProfiles(); loadFollows(); saveMyProfile(); }
function kiru(){
  var n=document.getElementById('myName').value.trim();
  var c=document.getElementById('myCode').value.trim().toUpperCase();
  var err=document.getElementById('errorMsg');
  if(!n){ err.innerText='Атыңды жаз!'; return; }
  if(c!=='TUGAN-2027'){ err.innerText='Код қате! Дұрыс код: TUGAN-2027'; return; }
  err.innerText='';
  myName=n; myId=getIdForName(n);
  var s=n.toLowerCase().replace(/\s+/g,'_');
  try{ myAvatar=localStorage.getItem('tuys_avatar_'+s)||'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'; myBio=localStorage.getItem('tuys_bio_'+s)||'Өзім туралы...'; localStorage.setItem('tuys_name',myName); }catch(e){}
  showApp();
}
if(myName) showApp();
var U={active:false, paused:false, cancelled:false, postId:'', done:0, total:0, start:0, chunks:[], text:'', thumb:''};
function togglePauseUpload(){ if(!U.active) return; U.paused=!U.paused; document.getElementById('pauseBtn').innerText=U.paused?'▶️ Жалғастыру':'⏸️ Тоқтату'; document.getElementById('uploadStatus').innerText=U.paused?'⏸️ Тоқтатылды':'📤 Жүктелуде...'; if(!U.paused) doChunks(); }
function cancelUpload(){ U.cancelled=true; U.active=false; document.getElementById('uploadBox').classList.remove('active'); document.getElementById('publishBtn').disabled=false; document.getElementById('publishBtn').innerText='✦ Жариялау'; document.getElementById('uploadErr').innerText='Жүктеу тоқтатылды'; }
async function retryUpload(){ document.getElementById('retryBtn').classList.add('hide'); U.cancelled=false; U.paused=false; await doChunks(); }
async function doChunks(){
  var totalBytes=tmpPreview.length;
  var i=U.done;
  while(i < U.chunks.length){
    if(U.cancelled) return;
    if(U.paused){ await new Promise(function(r){ setTimeout(r,500); }); continue; }
    var ok=false, tries=0;
    while(!ok && tries<3 && !U.cancelled && !U.paused){
      try{ await db.collection(CHUNK).add({postId:U.postId, idx:i, data:U.chunks[i]}); ok=true; }
      catch(e){ tries++; await new Promise(function(r){ setTimeout(r,1500); }); if(tries>=3){ document.getElementById('uploadErr').innerText='Интернет үзілді! Қайта көруді бас.'; document.getElementById('retryBtn').classList.remove('hide'); return; } }
    }
    if(ok){ U.done=i+1; var pct=Math.round(U.done/U.total*100); document.getElementById('progressBar').style.width=pct+'%'; var elapsed=(Date.now()-U.start)/1000; var speed=elapsed>1 ? (U.done*400000/elapsed) : 0; document.getElementById('uploadDetail').innerText=pct+'% • '+U.done+' / '+U.total+' бөлік'; document.getElementById('uploadSpeed').innerText=speed>0 ? '⚡ '+(speed/1024/1024).toFixed(2)+' МБ/сек • Қалды: ~'+Math.ceil((totalBytes-U.done*400000)/Math.max(speed,1))+' сек' : ''; }
    i++;
    await new Promise(function(r){ setTimeout(r,50); });
  }
  if(U.done>=U.total){ document.getElementById('uploadStatus').innerText='✅ Дайын!'; document.getElementById('postMsg').innerText='✅ Шықты!'; document.getElementById('uploadBox').classList.remove('active'); U.active=false; tmpPreview=''; tmpThumb=''; document.getElementById('postText').value=''; document.getElementById('preview').innerHTML=''; document.getElementById('publishBtn').disabled=false; document.getElementById('publishBtn').innerText='✦ Жариялау'; setTimeout(function(){ bet(1); },700); }
}
function openModal(p){ if(!p) return; if(p.type==='video' && !p.media) return alert('Видео әлі жүктелуде, біраз күт...'); currentPostId=p.id; if(p.type==='video'){ document.getElementById('modalContent').innerHTML='<video src="'+p.media+'" controls autoplay playsinline '+(p.thumb?'poster="'+p.thumb+'"':'')+' style="width:100%"></video>'; } else { document.getElementById('modalContent').innerHTML='<img src="'+p.media+'">'; } document.getElementById('modalText').innerText='@'+p.author+' • '+p.text; document.getElementById('modalDelBtn').style.display=(p.author===myName?'block':'none'); document.getElementById('modal').classList.remove('hide'); }
function closeModal(){ document.getElementById('modal').classList.add('hide'); document.getElementById('modalContent').innerHTML=''; currentPostId=null; }
function deleteCurrentPost(){ if(!currentPostId) return; var p=posts.find(function(x){ return x.id===currentPostId; }); if(!p||p.author!==myName) return alert('Өзіңдікін ғана өшіре аласың!'); if(!confirm('Өшіру керек пе?')) return; var id=currentPostId; closeModal(); deletedIds.push(id); try{ localStorage.setItem('tuys_deleted',JSON.stringify(deletedIds)); }catch(e){} posts=posts.filter(function(x){ return x.id!==id; }); render(); if(db){ db.collection(CHUNK).where('postId','==',id).get().then(function(s){ s.forEach(function(doc){ doc.ref.delete(); }); return db.collection(COL).doc(id).delete(); }); } }
function gridThumb(p){ if(p.type==='video'){ if(p.thumb) return '<img src="'+p.thumb+'"><div class="play-mini">▶</div>'; if(p.media) return '<video src="'+p.media+'" preload="metadata" muted playsinline></video><div class="play-mini">▶</div>'; return '<div style="display:flex;align-items:center;justify-content:center;height:100%;color:#fff">⏳</div>'; } return '<img src="'+p.media+'">'; }
function openOther(name){ currentOther=name; document.getElementById('otherName').innerText=name; document.getElementById('otherId').innerText='ID: '+idOf(name)+' • '+posts.filter(function(p){ return p.author===name; }).length+' видео'; document.getElementById('otherAvatar').src=av(name); document.getElementById('otherBio').innerText=bioOf(name); document.getElementById('otherFollowBtn').innerText=isFollowing(name)?'Жазылған ✓':'Жазылу'; var list=posts.filter(function(p){ return p.author===name; }); var h=''; if(!list.length) h='<p style="color:#999">Әлі видео жоқ</p>'; list.forEach(function(p){ h+='<div onclick="openModalById(\''+p.id+'\')">'+gridThumb(p)+'</div>'; }); document.getElementById('otherPosts').innerHTML=h; document.getElementById('otherProfile').classList.remove('hide'); }
function closeOther(){ document.getElementById('otherProfile').classList.add('hide'); }
function openChatFromProfile(){ if(!currentOther) return; var n=currentOther; closeOther(); if(norm(n)===norm(myName)) return alert('⛔ Өзің!'); if(!people.some(function(p){ return norm(p.name)===norm(n); })){ people.push({name:n,desc:'Туыс',uid:idOf(n)}); try{ localStorage.setItem('tuys_people_v2',JSON.stringify(people)); }catch(e){} renderChatList(); } openChat(n,idOf(n)); }
function openModalById(id){ var p=posts.find(function(x){ return x.id===id; }); if(p) openModal(p); addView(id); }
function render(){
var feedPosts=getFeedPosts();
var h='';
if(feedPosts.length===0){ h='<div style="height:calc(100vh - 60px);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:30px;text-align:center"><div style="font-size:70px">🎬</div><h2>Әлі видео жоқ</h2><p style="color:#aaa;margin-top:8px">+ басып бірінші видео сал</p></div>'; }
feedPosts.forEach(function(p){
var isL=likedIds.indexOf(p.id)>=0, isS=savedIds.indexOf(p.id)>=0;
var media='';
if(p.type==='video'){
  if(p.media){ media='<video src="'+p.media+'" loop muted playsinline preload="metadata" '+(p.thumb?'poster="'+p.thumb+'"':'')+' onclick="if(this.paused){this.play();this.muted=false}else this.pause()"></video><div class="play-center">▶</div>'; }
  else if(p.thumb){ media='<img src="'+p.thumb+'" onclick="openModalById(\''+p.id+'\')"><div class="play-center">▶</div>'; }
  else { media='<div style="color:#fff;text-align:center">⏳ Видео жүктелуде...</div>'; }
} else { media='<img src="'+p.media+'" onclick="openModalById(\''+p.id+'\')">'; }
h+='<div class="video-card">'+media+'<div class="side"><img class="side-avatar" src="'+av(p.author)+'" onclick="openOther(\''+p.author+'\')"><div class="side-btn '+(isL?'liked':'')+'" onclick="toggleLike(\''+p.id+'\','+p.likes+')">❤️</div><div class="side-count">'+p.likes+'</div><div class="side-btn" onclick="openComments(\''+p.id+'\')">💬</div><div class="side-btn '+(isS?'saved':'')+'" onclick="toggleSave(\''+p.id+'\',this)">⭐</div></div><div class="video-overlay" onclick="openOther(\''+p.author+'\')"><b>@'+p.author+' • '+idOf(p.author)+'</b><p>'+(p.text||'')+'</p></div></div>'; });
document.getElementById('feed').innerHTML=h;
var list=[]; if(currentTab==='all') list=posts.filter(function(p){ return p.author===myName; }); if(currentTab==='saved') list=posts.filter(function(p){ return savedIds.indexOf(p.id)>=0; }); if(currentTab==='liked') list=posts.filter(function(p){ return likedIds.indexOf(p.id)>=0; });
var my=''; list.forEach(function(p){ my+='<div onclick="openModalById(\''+p.id+'\')">'+gridThumb(p)+'</div>'; });
document.getElementById('myPosts').innerHTML=my; document.getElementById('noPost').style.display=list.length?'none':'block';
}
function toggleLike(id,likes){ var i=likedIds.indexOf(id); if(i>=0){ likedIds.splice(i,1); if(db) db.collection(COL).doc(id).update({likes:Math.max(0,likes-1)}); } else { likedIds.push(id); if(db) db.collection(COL).doc(id).update({likes:likes+1}); } try{ localStorage.setItem('tuys_liked',JSON.stringify(likedIds)); }catch(e){} }
function toggleSave(id,el){ var i=savedIds.indexOf(id); var saved=false; if(i>=0) savedIds.splice(i,1); else { savedIds.push(id); saved=true; } try{ localStorage.setItem('tuys_saved',JSON.stringify(savedIds)); }catch(e){} if(el) el.classList.toggle('saved',saved); alert(saved?'⭐ Сақталды!':'⭐ Алынды'); if(currentTab!=='all') render(); }
function setTab(t,el){ currentTab=t; document.querySelectorAll('.tab').forEach(function(x){ x.classList.remove('active'); }); el.classList.add('active'); render(); }
function toggleMenu(e){ e.stopPropagation(); document.getElementById('hiddenMenu').classList.toggle('hide'); }
document.addEventListener('click',function(){ var m=document.getElementById('hiddenMenu'); if(m) m.classList.add('hide'); });
function editProfile(){ var b=prompt('Өзің туралы жаз:',myBio); if(b!==null){ myBio=b; saveMyProfile(); document.getElementById('bioText').innerText=myBio; } }
var avatarInput=document.getElementById('avatarInput'); if(avatarInput) avatarInput.addEventListener('change',function(e){ var f=e.target.files[0]; if(!f) return; var r=new FileReader(); r.onload=function(ev){ compressImage(ev.target.result,function(c){ myAvatar=c; saveMyProfile(); document.getElementById('myAvatar').src=myAvatar; render(); }); }; r.readAsDataURL(f); e.target.value=''; });
var postFile=document.getElementById('postFile'); if(postFile) postFile.addEventListener('change',function(e){ var f=e.target.files[0]; if(!f) return; if(f.size>50*1024*1024){ alert('50МБ-тан үлкен!'); e.target.value=''; return; } tmpType=f.type.indexOf('video')===0?'video':'image'; tmpThumb=''; var r=new FileReader(); r.onload=function(ev){ var d=ev.target.result; if(tmpType==='image'){ compressImage(d,function(c){ tmpPreview=c; document.getElementById('fileInfo').innerText='Сурет дайын ✅'; document.getElementById('preview').innerHTML='<img src="'+c+'" style="width:100%;border-radius:12px">'; }); } else { tmpPreview=d; document.getElementById('fileInfo').innerText='Видео ✅ '+(f.size/1024/1024).toFixed(1)+' МБ - превью жасалуда...'; document.getElementById('preview').innerHTML='<video src="'+d+'" controls style="width:100%;max-height:300px;border-radius:12px"></video>'; makeVideoThumb(d,function(thumb){ tmpThumb=thumb||''; if(tmpThumb){ document.getElementById('fileInfo').innerText='Видео ✅ Превью дайын ✅'; } }); } }; r.readAsDataURL(f); });
async function postJasau(){
  var t=document.getElementById('postText').value||'Жаңа видео ❤️';
  if(!tmpPreview){ alert('Алдымен видео / сурет таңда!'); return; }
  if(!db){ alert('Firebase қосылмаған!'); return; }
  if(U.active){ alert('Қазір жүктеліп жатыр, күте тұр!'); return; }
  var btn=document.getElementById('publishBtn'); btn.disabled=true; btn.innerText='Жүктелуде...';
  document.getElementById('uploadErr').innerText=''; document.getElementById('postMsg').innerText='';
  var chunks=splitChunks(tmpPreview);
  try{
    if(chunks.length<=1){
      document.getElementById('uploadBox').classList.add('active');
      document.getElementById('uploadStatus').innerText='📤 Жүктелуде... 50%';
      document.getElementById('progressBar').style.width='50%';
      await db.collection(COL).add({author:myName,text:t,type:tmpType,media:tmpPreview,thumb:tmpThumb||'',likes:0,views:0,ts:Date.now(),chunked:false});
      document.getElementById('uploadStatus').innerText='✅ Дайын!';
      document.getElementById('postMsg').innerText='✅ Шықты!';
      document.getElementById('uploadBox').classList.remove('active');
      tmpPreview=''; tmpThumb=''; document.getElementById('postText').value=''; document.getElementById('preview').innerHTML='';
      btn.disabled=false; btn.innerText='✦ Жариялау';
      setTimeout(function(){ bet(1); },700);
    } else {
      var ref=await db.collection(COL).add({author:myName,text:t,type:tmpType,media:'',thumb:tmpThumb||'',likes:0,views:0,ts:Date.now(),chunked:true});
      U={active:true, paused:false, cancelled:false, postId:ref.id, done:0, total:chunks.length, start:Date.now(), chunks:chunks, text:t, thumb:tmpThumb||''};
      document.getElementById('uploadBox').classList.add('active');
      document.getElementById('pauseBtn').innerText='⏸️ Тоқтату';
      await doChunks();
    }
  }catch(e){ document.getElementById('uploadErr').innerText='Қате: '+e.message; document.getElementById('retryBtn').classList.remove('hide'); btn.disabled=false; btn.innerText='✦ Жариялау'; }
}
function bet(n){ if(U.active && !U.paused && n!==0){ if(!confirm('Видео жүктеліп жатыр! Өту керек пе?')) return; togglePauseUpload(); } ['p1','p2','pUpload','p3'].forEach(function(id){ document.getElementById(id).classList.add('hide'); }); if(n===0) document.getElementById('pUpload').classList.remove('hide'); if(n===1) document.getElementById('p1').classList.remove('hide'); if(n===2) document.getElementById('p2').classList.remove('hide'); if(n===3) document.getElementById('p3').classList.remove('hide'); ['n1','n2','n3'].forEach(function(id){ document.getElementById(id).classList.remove('on'); }); if(n===1) document.getElementById('n1').classList.add('on'); if(n===2) document.getElementById('n2').classList.add('on'); if(n===3) document.getElementById('n3').classList.add('on'); }
function shigu(){ if(U.active){ alert('Алдымен жүктеуді тоқтат!'); return; } if(!confirm('Шығу керек пе?')) return; try{ localStorage.removeItem('tuys_name'); }catch(e){} location.reload(); }

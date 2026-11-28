var firebaseConfig={apiKey:"AIzaSyBmuNU_hM7ZwdnpEGt200s_C8HYcwdZsW8",authDomain:"qosshy-joly.firebaseapp.com",projectId:"qosshy-joly",storageBucket:"qosshy-joly.firebasestorage.app",messagingSenderId:"43683240461",appId:"1:43683240461:web:a9b3cdccbb20e8141a5344"};
var COL="tuys_posts_only", CHATCOL="tuys_chats_id", CHUNK="tuys_chunks", PROF="tuys_profiles", FOL="tuys_follows", COMM="tuys_comments";
var db=null; try{ firebase.initializeApp(firebaseConfig); db=firebase.firestore(); }catch(e){}
var posts=[], myName=''; try{ myName=localStorage.getItem('tuys_name')||''; }catch(e){}
function getIdForName(n){ var k='tuys_myid_'+n.toLowerCase().replace(/\s+/g,'_'); var v=null; try{ v=localStorage.getItem(k); }catch(e){} if(!v){ v='T-'+Math.floor(1000+Math.random()*9000); try{ localStorage.setItem(k,v); }catch(e){} } return v; }
var myId=myName?getIdForName(myName):'';
var myAvatar='https://cdn-icons-png.flaticon.com/512/3135/3135715.png';
var myBio='Өзім туралы...';
if(myName){ try{ myAvatar=localStorage.getItem('tuys_avatar_'+myName.toLowerCase().replace(/\s+/g,'_'))||myAvatar; myBio=localStorage.getItem('tuys_bio_'+myName.toLowerCase().replace(/\s+/g,'_'))||myBio; }catch(e){} }
var profiles={}, follows=[], tmpType='image', tmpPreview='', tmpThumb='', currentTab='all', currentPostId=null, currentOther=null, currentChat=null, currentChatId=null, chatMsgs=[], chatTimer=null, currentCommentId=null, chunkLoading={};
var people=[]; try{ people=JSON.parse(localStorage.getItem('tuys_people_v2')||'[]'); }catch(e){ people=[]; }
var likedIds=[]; try{ likedIds=JSON.parse(localStorage.getItem('tuys_liked')||'[]'); }catch(e){}
var savedIds=[]; try{ savedIds=JSON.parse(localStorage.getItem('tuys_saved')||'[]'); }catch(e){}
var deletedIds=[]; try{ deletedIds=JSON.parse(localStorage.getItem('tuys_deleted')||'[]'); }catch(e){}
people=people.filter(function(p){ return p && p.name && p.uid!==myId; });
function norm(s){ return String(s||'').toLowerCase().replace(/\s+/g,'').replace(/[^a-z0-9а-яё]/gi,''); }
function av(name){ return (profiles[name]&&profiles[name].avatar)||'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'; }
function bioOf(name){ return (profiles[name]&&profiles[name].bio)||'Өзім туралы...'; }
function idOf(name){ return (profiles[name]&&profiles[name].myId)||'T-????'; }
function chatKeyById(a,b){ return [String(a).toUpperCase(),String(b).toUpperCase()].sort().join('__'); }
function copyMyId(){ try{ navigator.clipboard.writeText(myId); alert('✅ ID көшірілді: '+myId); }catch(e){ prompt('ID-ді көшіріп ал:',myId); } }
function fixMyId(){ if(!confirm('ID-ді жаңарту керек пе?')) return; var k='tuys_myid_'+myName.toLowerCase().replace(/\s+/g,'_'); var v='T-'+Math.floor(1000+Math.random()*9000); try{ localStorage.setItem(k,v); }catch(e){} myId=v; saveMyProfile(); document.getElementById('myId').innerText=myId; document.getElementById('myIdBox').innerText=myId; alert('✅ Жаңа ID-ң: '+myId); }
function loadProfiles(){ if(!db) return; db.collection(PROF).onSnapshot(function(s){ s.forEach(function(doc){ profiles[doc.id]=doc.data(); }); if(profiles[myName]){ myAvatar=profiles[myName].avatar||myAvatar; myBio=profiles[myName].bio||myBio; document.getElementById('myAvatar').src=myAvatar; document.getElementById('bioText').innerText=myBio; } document.getElementById('myId').innerText=myId; document.getElementById('myIdBox').innerText=myId; render(); renderChatList(); }); }
function saveMyProfile(){ var s=myName.toLowerCase().replace(/\s+/g,'_'); try{ localStorage.setItem('tuys_avatar_'+s,myAvatar); localStorage.setItem('tuys_bio_'+s,myBio); localStorage.setItem('tuys_myid_'+s,myId); }catch(e){} if(db) db.collection(PROF).doc(myName).set({avatar:myAvatar,bio:myBio,myId:myId,updated:Date.now()},{merge:true}); }
function loadFollows(){ if(!db) return; db.collection(FOL).onSnapshot(function(s){ follows=[]; s.forEach(function(doc){ follows.push(doc.data()); }); updateCounts(); render(); }); }
function isFollowing(to){ return follows.some(function(f){ return norm(f.from)===norm(myName) && norm(f.to)===norm(to); }); }
function toggleFollow(name){ if(!db) return; if(isFollowing(name)){ db.collection(FOL).where('from','==',myName).get().then(function(s){ s.forEach(function(d){ if(norm(d.data().to)===norm(name)) d.ref.delete(); }); }); } else { db.collection(FOL).add({from:myName,to:name,ts:Date.now()}); } }
function toggleFollowOther(){ if(currentOther) toggleFollow(currentOther); setTimeout(function(){ if(currentOther) openOther(currentOther); },400); }
function openPeople(type){ var title='Адамдар', list=[]; if(type==='followers'){ title='Оқырмандар'; list=follows.filter(function(f){ return norm(f.to)===norm(myName); }).map(function(f){ return f.from; }); } if(type==='following'){ title='Жазылымдар'; list=follows.filter(function(f){ return norm(f.from)===norm(myName); }).map(function(f){ return f.to; }); } if(type==='friends'){ title='Достар'; list=people.map(function(p){ return p.name; }); } if(type==='likes'){ document.getElementById('peopleTitle').innerText='Лайктар'; document.getElementById('peopleList').innerHTML='<p>Барлық лайк: '+posts.reduce(function(a,p){ return a+p.likes; },0)+'</p>'; document.getElementById('peopleSheet').classList.remove('hide'); return; } var h=''; if(!list.length) h='<p style="color:#999">Әлі ешкім жоқ</p>'; list.forEach(function(n){ var fol=isFollowing(n); h+='<div style="display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px solid #eee"><img src="'+av(n)+'" style="width:44px;height:44px;border-radius:50%"><b>'+n+'</b><p style="font-size:12px;color:#888">'+idOf(n)+'</p><button class="follow-btn '+(fol?'following':'follow')+'" style="margin-left:auto" onclick="toggleFollow(\''+n+'\');setTimeout(function(){openPeople(\''+type+'\')},500)">'+(fol?'Жазылған ✓':'Жазылу')+'</button></div>'; }); document.getElementById('peopleTitle').innerText=title; document.getElementById('peopleList').innerHTML=h; document.getElementById('peopleSheet').classList.remove('hide'); }
function closePeople(){ document.getElementById('peopleSheet').classList.add('hide'); }
function updateCounts(){ var l=0; posts.forEach(function(p){ if(p.author===myName) l+=p.likes; }); document.getElementById('cntLikes').innerText=l; document.getElementById('cntFollowing').innerText=follows.filter(function(f){ return norm(f.from)===norm(myName); }).length; document.getElementById('cntFollowers').innerText=follows.filter(function(f){ return norm(f.to)===norm(myName); }).length; document.getElementById('cntFriends').innerText=people.length; }
function showAddPerson(){ bet(2); document.getElementById('addPersonBox').classList.remove('hide'); }
function addPersonById(){
  var id=document.getElementById('newPersonId').value.trim().toUpperCase();
  var d=document.getElementById('newPersonDesc').value.trim()||'Туыс';
  if(!id) return alert('ID жаз!');
  if(id===myId.toUpperCase()) return alert('⛔ Бұл сенің өз ID-ң!');
  if(people.some(function(p){ return (p.uid||'').toUpperCase()===id; })) return alert('Бұл адам қосылған!');
  if(!db) return alert('Firebase қосылмаған!');
  db.collection(PROF).where('myId','==',id).get().then(function(s){
    var found=null; if(!s.empty){ s.forEach(function(doc){ found=doc.id; }); }
    var nameToSave=found||d;
    if(norm(nameToSave)===norm(myName)) return alert('⛔ Өзіңді қоса алмайсың!');
    people.push({name:nameToSave,desc:d,uid:id});
    try{ localStorage.setItem('tuys_people_v2',JSON.stringify(people)); }catch(e){}
    document.getElementById('newPersonId').value=''; document.getElementById('newPersonDesc').value='';
    document.getElementById('addPersonBox').classList.add('hide');
    alert('✅ '+nameToSave+' ('+id+') қосылды!');
    renderChatList();
  }).catch(function(){
    people.push({name:d,desc:'Туыс',uid:id});
    try{ localStorage.setItem('tuys_people_v2',JSON.stringify(people)); }catch(e){}
    alert('✅ '+d+' ('+id+') қосылды!');
    renderChatList();
  });
}
function deletePerson(){ if(!currentChat) return; if(!confirm(currentChat+'-ты өшіру керек пе?')) return; people=people.filter(function(p){ return norm(p.name)!==norm(currentChat); }); try{ localStorage.setItem('tuys_people_v2',JSON.stringify(people)); }catch(e){} closeChat(); renderChatList(); }
function renderChatList(){ var h=''; people.forEach(function(p){ h+='<div class="chat-item" onclick="openChat(\''+p.name+'\',\''+(p.uid||idOf(p.name))+'\')"><img src="'+av(p.name)+'"><div><b>'+p.name+'</b><p style="color:#888;font-size:13px">'+(p.desc||'Туыс')+' • '+(p.uid||idOf(p.name))+'</p></div><span style="margin-left:auto">›</span></div>'; }); document.getElementById('chatList').innerHTML=h; document.getElementById('noChat').style.display=people.length?'none':'block'; }
function fetchChat(){ if(!db||!currentChatId) return; var k=chatKeyById(myId,currentChatId); db.collection(CHATCOL).get().then(function(s){ var arr=[]; s.forEach(function(doc){ var d=doc.data(); if(d.key===k) arr.push(d); }); arr.sort(function(a,b){ return (a.ts||0)-(b.ts||0); }); var seen={}; var uniq=[]; arr.forEach(function(m){ var id=m.ts+'_'+m.text+'_'+m.fromId; if(!seen[id]){ seen[id]=1; uniq.push(m); } }); chatMsgs=uniq; renderChatMsgs(); }); }
function openChat(n,uid){ if(norm(n)===norm(myName)) return alert('⛔ Бұл өзің!'); currentChat=n; currentChatId=uid||idOf(n); document.getElementById('chatViewName').innerText=n; document.getElementById('chatAvatar').src=av(n); document.getElementById('chatDebug').innerText='Сен: '+myId+' • Ол: '+currentChatId; document.getElementById('chatView').classList.remove('hide'); chatMsgs=[]; renderChatMsgs(); fetchChat(); if(chatTimer) clearInterval(chatTimer); chatTimer=setInterval(fetchChat,2000); }
function renderChatMsgs(){ var h=''; if(!chatMsgs.length) h='<p style="text-align:center;color:#999">Әлі хат жоқ</p>'; chatMsgs.forEach(function(m){ var mine=m.fromId===myId; h+='<div class="msg '+(mine?'mine':'theirs')+'"><b style="font-size:11px;opacity:.7">'+(mine?'Сен':m.from)+'</b><br>'+(m.text||'')+'</div>'; }); document.getElementById('chatMsgs').innerHTML=h; var el=document.getElementById('chatMsgs'); el.scrollTop=el.scrollHeight; }
function sendChat(){ var inp=document.getElementById('chatInput'); var v=inp.value.trim(); if(!v||!currentChat) return; inp.value=''; var m={key:chatKeyById(myId,currentChatId),from:myName,fromId:myId,to:currentChat,toId:currentChatId,text:v,ts:Date.now()}; chatMsgs.push(m); renderChatMsgs(); if(db) db.collection(CHATCOL).add(m).catch(function(e){ alert('Хат бармады: '+e.message); }); }
function closeChat(){ document.getElementById('chatView').classList.add('hide'); if(chatTimer) clearInterval(chatTimer); }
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

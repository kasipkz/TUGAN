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

(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const characters = window.TRIA_CHARACTERS;
  const powers = window.TRIA_POWERS;
  const ownerOrder = ['altena','minerva','libernus'];
  const escape = text => String(text).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const character = id => characters.find(c=>c.id===id);
  const ownerPowers = id => powers.filter(p=>p.owner===id);
  const allPowers = [];
  for(let i=0;i<Math.max(...ownerOrder.map(id=>ownerPowers(id).length));i++) {
    ownerOrder.forEach(id=>{const p=ownerPowers(id)[i];if(p)allPowers.push(p);});
  }
  const pageSize=6;
  let filter='all', page=0, profileOwner='minerva', viewerItems=[], viewerIndex=0, viewerTrigger=null;
  const lightbox=$('#power-lightbox');
  const filtered=()=>filter==='all'?allPowers:ownerPowers(filter);
  $('#power-filters').innerHTML=[['all','전체',powers.length],...ownerOrder.map(id=>[id,character(id).name,ownerPowers(id).length])].map(([id,name,count])=>`<button type="button" data-power-owner="${id}" aria-pressed="${id==='all'}">${name}<span>${count}</span></button>`).join('');
  function imageButton(p,small=false){return `<button class="${small?'profile-power-tile':'power-tile'}" type="button" data-power-id="${p.id}" data-power-context="${small?'profile':'gallery'}" aria-haspopup="dialog" aria-controls="power-lightbox" aria-label="${character(p.owner).name}, ${escape(p.title)} 원본 확대"><img src="${p.preview}" alt="${character(p.owner).name}의 ${escape(p.title)} 권능 일러스트" width="${p.width}" height="${p.height}" loading="lazy" decoding="async"><span class="power-tile-meta">${small?'':`<span class="eyebrow">${character(p.owner).name}</span>`}<span class="power-tile-title">${escape(p.title)}</span>${small?'':`<span class="power-tile-caption">${escape(p.caption)}</span><span class="power-tile-open">원본 크게 보기 ↗</span>`}</span></button>`;}
  function renderGallery(){
    const list=filtered(),pages=Math.ceil(list.length/pageSize);
    page=Math.max(0,Math.min(page,pages-1));
    $('#power-grid').innerHTML=list.slice(page*pageSize,(page+1)*pageSize).map(p=>imageButton(p)).join('');
    $('#power-filters').querySelectorAll('[data-power-owner]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.powerOwner===filter)));
    $('#power-summary').textContent=`${filter==='all'?'트리아르케':character(filter).name} · ${list.length}개의 장면 중 ${page*pageSize+1}–${Math.min((page+1)*pageSize,list.length)}`;
    $('#power-page-count').textContent=`${page+1} / ${pages}`;
    $('#power-page-prev').disabled=page===0;
    $('#power-page-next').disabled=page===pages-1;
  }
  function showOwner(id){filter=(id==='all'||ownerOrder.includes(id))?id:'all';page=0;renderGallery();}
  $('#power-filters').addEventListener('click',e=>{const b=e.target.closest('[data-power-owner]');if(b)showOwner(b.dataset.powerOwner);});
  $('#power-page-prev').addEventListener('click',()=>{if(page>0){page--;renderGallery();$('#main').scrollTop=0;}});
  $('#power-page-next').addEventListener('click',()=>{if((page+1)*pageSize<filtered().length){page++;renderGallery();$('#main').scrollTop=0;}});
  function renderViewer(){
    const p=viewerItems[viewerIndex];if(!p)return;
    $('#power-lightbox-title').textContent=p.title;
    $('#power-lightbox-owner').textContent=`${character(p.owner).name} · ${character(p.owner).domain}`;
    $('#power-lightbox-caption').textContent=p.caption;
    $('#power-image-count').textContent=`${viewerIndex+1} / ${viewerItems.length}`;
    $('#power-image-status').textContent='원본 일러스트를 불러오는 중…';
    $('#power-lightbox-image').alt=`${character(p.owner).name}의 ${p.title} 권능 일러스트`;
    $('#power-lightbox-image').src=p.src;
  }
  function openViewer(id,context,trigger){
    const selected=powers.find(p=>p.id===id);if(!selected)return;
    viewerItems=context==='profile'?ownerPowers(selected.owner):filtered();
    viewerIndex=viewerItems.findIndex(p=>p.id===id);
    if(viewerIndex<0){viewerItems=[selected];viewerIndex=0;}
    viewerTrigger=trigger;
    renderViewer();
    if(!lightbox.open)lightbox.showModal();
    lightbox.scrollTop=0;
  }
  function moveViewer(delta){if(viewerItems.length){viewerIndex=(viewerIndex+delta+viewerItems.length)%viewerItems.length;renderViewer();}}
  document.addEventListener('click',e=>{
    const tile=e.target.closest('[data-power-id]');
    if(tile){openViewer(tile.dataset.powerId,tile.dataset.powerContext,tile);return;}
    const link=e.target.closest('[data-gallery-owner]');
    if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0)showOwner(link.dataset.galleryOwner);
  });
  $('#power-image-prev').addEventListener('click',()=>moveViewer(-1));
  $('#power-image-next').addEventListener('click',()=>moveViewer(1));
  $('#power-lightbox-close').addEventListener('click',()=>lightbox.close());
  lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close();});
  lightbox.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveViewer(e.key==='ArrowLeft'?-1:1);}});
  lightbox.addEventListener('close',()=>{if(viewerTrigger?.isConnected)viewerTrigger.focus({preventScroll:true});});
  $('#power-lightbox-image').addEventListener('load',()=>{$('#power-image-status').textContent='';});
  $('#power-lightbox-image').addEventListener('error',()=>{$('#power-image-status').textContent='이미지를 불러오지 못했어요. 연결을 확인한 뒤 다시 열어 주세요.';});
  function renderProfile(id){
    profileOwner=id;
    const items=ownerPowers(id);
    $('#profile-power-grid').innerHTML=items.slice(0,3).map(p=>imageButton(p,true)).join('');
    $('#profile-all-powers').textContent=`${character(id).name}의 권능 ${items.length}개 모두 보기 →`;
  }
  $('#profile-all-powers').addEventListener('click',()=>showOwner(profileOwner));
  window.TRIA_POWERS_UI={profile:renderProfile};
  renderGallery();
})();

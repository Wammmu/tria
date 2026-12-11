(() => {
  'use strict';
  const characters = window.TRIA_CHARACTERS;
  const config = window.TRIA_CONFIG;
  const $ = selector => document.querySelector(selector);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function chatUrl(character) {
    const value = config.characters[character.id]?.chatUrl?.trim();
    if (value) {
      try { const url = new URL(value); if (url.protocol === 'https:') return url.href; } catch (_) { /* Not connected yet. */ }
    }
    return '';
  }

  // One selected view occupies the content pane; other sections leave the layout.
  const viewNames = {intro:'서막',triarche:'트리아르케',world:'세계관',goddesses:'세 여신',powers:'권능',sanctuaries:'성역',council:'삼여신 회의'};
  const main = $('#main');
  function showView(id, focus = false) {
    if (!Object.hasOwn(viewNames,id)) id = 'intro';
    document.querySelectorAll('[data-view]').forEach(section => { section.hidden = section.dataset.view !== id; });
    document.querySelectorAll('[data-nav]').forEach(link => {
      if(link.dataset.nav === id) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    });
    main.scrollTop = 0;
    main.setAttribute('aria-label',viewNames[id]);
    document.title = id === 'intro' ? 'TRIA — 세 여신의 시대' : `${viewNames[id]} — TRIA`;
    if(focus) main.focus({preventScroll:true});
  }
  function route() {
    const hash = location.hash.slice(1);
    showView(characters.some(c=>c.id===hash) ? 'goddesses' : hash);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const id = link.getAttribute('href').slice(1);
    if(!Object.hasOwn(viewNames,id)) return;
    event.preventDefault();
    if(location.hash !== `#${id}`) history.pushState(null,'',`#${id}`);
    showView(id,true);
  });
  window.addEventListener('hashchange',route);
  window.addEventListener('popstate',route);
  route();

  $('#character-grid').innerHTML = characters.map(c => `
    <article class="character-card" id="${c.id}">
      <button class="profile-link" type="button" data-character="${c.id}" aria-haspopup="dialog" aria-controls="profile-dialog" aria-label="${c.name} 상세 프로필 열기 및 테마곡 재생">
        <span class="portrait"><img src="assets/images/${c.id}.webp" alt="${c.name} 캐릭터 일러스트" width="1024" height="1024" loading="lazy"><span class="portrait-number" aria-hidden="true">${c.symbol}</span><span class="portrait-tag">${c.domain}</span></span>
        <span class="character-info"><span class="character-title"><span class="card-name">${c.name}</span><span class="card-latin">${c.latin}</span></span><span class="motto">“${c.motto}”</span><span class="card-action"><span>프로필 펼치기<small>♫ 여신의 테마곡과 함께</small></span><span class="card-arrow" aria-hidden="true">＋</span></span></span>
      </button>
    </article>`).join('');

  const tabs = $('#sanctuary-tabs');
  tabs.innerHTML = characters.map((c,i)=>`<button type="button" role="tab" id="tab-${c.id}" aria-controls="sanctuary-panel" aria-selected="${i===0}" tabindex="${i===0?0:-1}" data-place="${c.id}">${c.name}</button>`).join('');
  function showPlaces(id) {
    const c = characters.find(c=>c.id===id);
    tabs.querySelectorAll('button').forEach(b=>{ const active=b.dataset.place===id; b.setAttribute('aria-selected',String(active)); b.tabIndex=active?0:-1; });
    const panel=$('#sanctuary-panel');
    panel.setAttribute('aria-labelledby',`tab-${id}`);
    panel.innerHTML = [{kind:'temple',type:'신의 거처',title:c.temple,body:c.templeText},{kind:'origin',type:'신앙의 근원지',title:c.origin,body:c.originText}].map((p,i)=>`<article class="place"><div class="place-image"><img src="assets/images/${p.kind}-${c.id}.webp" alt="${p.title}의 풍경" width="1408" height="576" loading="lazy"><span class="place-type">${p.type}</span></div><div class="place-meta"><span>0${i+1}</span><h3>${p.title}</h3></div><p>${p.body}</p></article>`).join('');
  }
  tabs.addEventListener('click',e=>{const b=e.target.closest('[data-place]');if(b)showPlaces(b.dataset.place);});
  tabs.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();const buttons=[...tabs.querySelectorAll('button')];const current=buttons.indexOf(document.activeElement);
    const index=e.key==='Home'?0:e.key==='End'?buttons.length-1:(current+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length;
    showPlaces(buttons[index].dataset.place);buttons[index].focus();
  });
  showPlaces('minerva');

  const audio=$('#theme-audio'), panel=$('#music-panel'), toggle=$('.sound-toggle'), select=$('#track-select'), status=$('#music-status');
  const dialog=$('#profile-dialog');
  let activeId='', playRequest=0, profileTrigger=null;
  select.innerHTML=characters.map(c=>`<option value="${c.id}">${c.name} · ${c.songKorean}</option>`).join('');
  function openPlayer(open) { panel.hidden=!open;toggle.setAttribute('aria-expanded',String(open)); }
  function musicStatus(message) { status.textContent=message;$('#profile-music-status').textContent=message; }
  function syncControls() {
    toggle.classList.toggle('is-playing',!audio.paused);
    $('#profile-play').textContent=audio.paused?'테마곡 재생':'일시 정지';
    $('#profile-play').setAttribute('aria-label',audio.paused?'테마곡 재생':'테마곡 일시 정지');
    $('#profile-volume').value=audio.volume;
  }
  function setTrack(id) {
    const c=characters.find(c=>c.id===id);if(!c)return;
    if(activeId!==id){audio.pause();audio.src=`assets/audio/${id}.mp3`;audio.load();activeId=id;}
    select.value=id;$('#track-title').textContent=c.song;audio.setAttribute('aria-label',`${c.name} 테마곡`);
  }
  async function playTrack(id, reveal=true) {
    const request=++playRequest;setTrack(id);if(reveal)openPlayer(true);
    try{await audio.play();}catch(error){if(request===playRequest && error.name!=='AbortError')musicStatus('재생 버튼을 눌러 음악을 시작해 주세요.');}
  }
  function openProfile(id, trigger) {
    const c=characters.find(c=>c.id===id);if(!c)return;
    profileTrigger=trigger;
    $('#profile-image').src=`assets/images/${c.id}.webp`;
    $('#profile-image').alt=`${c.name} 캐릭터 일러스트`;
    $('#profile-latin').textContent=c.latin;
    $('#profile-domain').textContent=c.domain;
    $('#profile-name').textContent=c.name;
    $('#profile-motto').textContent=`“${c.motto}”`;
    $('#profile-description').textContent=c.description;
    $('#profile-rumor').textContent=c.rumor;
    $('#profile-greeting').textContent=`“${c.firstLine}”`;
    $('#profile-song').textContent=c.song;
    $('#profile-traits').innerHTML=c.traits.map(t=>`<span>${escape(t)}</span>`).join('');
    const url=chatUrl(c);
    $('#profile-chat').innerHTML=url
      ? `<a class="button primary" href="${escape(url)}" target="_blank" rel="noopener noreferrer">${c.name}와 대화하기 <span aria-hidden="true">↗</span></a><p>외부 캐릭터 채팅이 새 탭에서 열립니다.</p>`
      : '<button class="button disabled" type="button" disabled>캐릭터 채팅 준비 중</button><p>여신의 이야기를 준비하고 있어요. 채팅은 곧 이어집니다.</p>';
    window.TRIA_POWERS_UI?.profile(c.id);
    openPlayer(false);
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    $('.profile-detail').scrollTop=0;
    playTrack(id,false);
    syncControls();
  }
  document.querySelectorAll('[data-character]').forEach(button=>button.addEventListener('click',()=>openProfile(button.dataset.character,button)));
  $('#profile-close').addEventListener('click',()=>dialog.close());
  $('#profile-all-powers').addEventListener('click',()=>{
    profileTrigger=null;
    dialog.close();
    if(location.hash !== '#powers') history.pushState(null,'','#powers');
    showView('powers',true);
  });
  dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
  dialog.addEventListener('close',()=>{if(profileTrigger)profileTrigger.focus({preventScroll:true});});
  // Native dialog handles Escape and focus trapping. Only the dedicated link navigates out.
  $('#profile-play').addEventListener('click',()=>{if(audio.paused)playTrack(activeId,false);else audio.pause();});
  $('#profile-volume').addEventListener('input',event=>{audio.volume=Number(event.target.value);});
  toggle.addEventListener('click',()=>openPlayer(panel.hidden));
  $('#music-close').addEventListener('click',()=>{openPlayer(false);toggle.focus();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!panel.hidden){openPlayer(false);toggle.focus();}});
  select.addEventListener('change',()=>playTrack(select.value));
  audio.addEventListener('play',()=>{syncControls();musicStatus('재생 중 · 창을 닫아도 음악은 이어집니다.');});
  audio.addEventListener('pause',()=>{syncControls();musicStatus('일시 정지됨 · 재생 버튼으로 이어 들을 수 있어요.');});
  audio.addEventListener('volumechange',syncControls);
  audio.addEventListener('ended',()=>{syncControls();musicStatus('테마곡이 끝났습니다. 다시 들으려면 재생을 눌러 주세요.');});
  audio.addEventListener('error',()=>{syncControls();musicStatus('음악을 불러오지 못했어요. 연결을 확인한 뒤 다시 재생해 주세요.');});
  setTrack('minerva');
  syncControls();
})();

(() => {
  'use strict';
  const id = new URLSearchParams(location.search).get('character');
  const c = window.TRIA_CHARACTERS.find(c=>c.id===id);
  const root=document.querySelector('#encounter-content');
  if(!c){root.innerHTML='<div class="encounter-story"><p class="eyebrow">TRIA · FIRST ENCOUNTER</p><h1>만나고 싶은 여신을 선택해 주세요.</h1><p>이 페이지의 여신을 찾을 수 없어요.</p><a class="button primary" href="index.html#goddesses">여신 목록으로 돌아가기 →</a></div>';return;}
  document.title=`${c.name}와의 첫 만남 — TRIA`;
  let chatUrl='';
  try{const url=new URL(window.TRIA_CONFIG.characters[c.id]?.chatUrl);if(url.protocol==='https:')chatUrl=url.href;}catch(_){}
  root.innerHTML=`<section class="encounter-scene"><img src="assets/images/temple-${c.id}.webp" alt="${c.temple}" width="1408" height="576"><div><p class="eyebrow">THE FIRST ENCOUNTER · ${c.latin}</p><h1>${c.name}와의 첫 만남</h1><p>${c.temple} · 대화 도입 미리보기</p></div></section><div class="encounter-grid"><aside class="encounter-profile"><img src="assets/images/${c.id}.webp" alt="${c.name}" width="1024" height="1024"><h2>${c.name}</h2><div class="traits">${c.traits.map(t=>`<span>${t}</span>`).join('')}</div><p>${c.rumor}</p></aside><section class="encounter-story" aria-label="대화 도입부"><p>${c.opening}</p><blockquote class="dialogue">“${c.firstLine}”</blockquote><div class="connection-notice" id="chat-connection"></div><p class="sound-label">♫ ${c.song}</p><audio controls preload="none" src="assets/audio/${c.id}.mp3" aria-label="${c.name} 테마곡"></audio></section></div>`;
  const connection=document.querySelector('#chat-connection');
  if(chatUrl){const a=document.createElement('a');a.className='button primary';a.href=chatUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent='캐릭터 채팅 시작하기 ↗';connection.append(a);const p=document.createElement('p');p.textContent='새 탭에서 캐릭터 채팅이 열립니다.';connection.append(p);}
  else{connection.innerHTML='<button class="button disabled" type="button" disabled>캐릭터 채팅 준비 중</button><p>아직 이야기를 준비하고 있어요. 지금은 첫 만남의 장면만 미리 볼 수 있습니다.</p>';}
})();

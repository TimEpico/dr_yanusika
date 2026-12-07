'use strict';
const gallery=document.querySelector('#gallery');
const more=document.querySelector('#more');
const lightbox=document.querySelector('#lightbox');
const fullPhoto=document.querySelector('#full-photo');
let filtered=PHOTOS, visible=8, current=0, touchX=null, returnFocus=null;
function renderGallery(){
  gallery.replaceChildren(...filtered.slice(0,visible).map((photo,index)=>{
    const button=document.createElement('button');
    button.className='photo-button';
    button.setAttribute('aria-label','Открыть фото: '+photo.caption);
    const img=document.createElement('img');
    img.src=photo.src;img.alt=photo.caption;img.loading='lazy';img.width=photo.width;img.height=photo.height;
    const caption=document.createElement('span');caption.textContent=photo.caption;
    button.append(img,caption);
    button.addEventListener('click',()=>{current=index;returnFocus=button;showPhoto();lightbox.showModal();document.body.classList.add('modal-open');});
    return button;
  }));
  more.hidden=visible>=filtered.length;
  document.querySelector('#album-status').textContent=`${Math.min(visible,filtered.length)} из ${filtered.length} воспоминаний`;
}
function showPhoto(){
  const photo=filtered[current];
  fullPhoto.src=photo.src;fullPhoto.alt=photo.caption;
  document.querySelector('#photo-caption').textContent=photo.caption;
  document.querySelector('#photo-counter').textContent=`${current+1} / ${filtered.length}`;
}
function stepPhoto(direction){current=(current+direction+filtered.length)%filtered.length;showPhoto();}
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
  document.querySelectorAll('[data-filter]').forEach(other=>other.setAttribute('aria-pressed',String(other===button)));
  filtered=button.dataset.filter==='Все'?PHOTOS:PHOTOS.filter(photo=>photo.category===button.dataset.filter);
  visible=8;renderGallery();
}));
more.addEventListener('click',()=>{const firstNew=visible;visible+=12;renderGallery();gallery.children[firstNew]?.focus({preventScroll:true});});
document.querySelector('#close-photo').addEventListener('click',()=>lightbox.close());
lightbox.addEventListener('close',()=>{document.body.classList.remove('modal-open');returnFocus?.focus({preventScroll:true});});
document.querySelector('#previous').addEventListener('click',()=>stepPhoto(-1));
document.querySelector('#next').addEventListener('click',()=>stepPhoto(1));
lightbox.addEventListener('keydown',event=>{if(event.key==='ArrowRight'){event.preventDefault();stepPhoto(1);}if(event.key==='ArrowLeft'){event.preventDefault();stepPhoto(-1);}});
fullPhoto.addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX;},{passive:true});
fullPhoto.addEventListener('touchend',event=>{if(touchX===null)return;const distance=event.changedTouches[0].clientX-touchX;if(Math.abs(distance)>45)stepPhoto(distance<0?1:-1);touchX=null;},{passive:true});
fullPhoto.addEventListener('touchcancel',()=>{touchX=null;},{passive:true});
document.querySelector('#wish').addEventListener('click',event=>{
  document.querySelector('#wish-message').textContent='Пусть сбудется самое заветное. С 25-летием, Янусик! ♡';
  event.currentTarget.textContent='Пусть всё сбудется ♡';
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('.confetti'))return;
  for(let i=0;i<45;i++){
    const piece=document.createElement('span');piece.className='confetti';piece.setAttribute('aria-hidden','true');
    piece.style.setProperty('--x',Math.random()*100+'vw');piece.style.setProperty('--delay',Math.random()*.6+'s');piece.style.setProperty('--color',['#a38ac3','#c8b3dc','#e4c5d6','#715089'][i%4]);
    document.body.append(piece);piece.addEventListener('animationend',()=>piece.remove(),{once:true});
  }
});
renderGallery();

let songFrame=document.querySelector('#song-frame');
function loadSongFrame(src){
  const nextFrame=songFrame.cloneNode(false);
  nextFrame.src=src;
  songFrame.replaceWith(nextFrame);
  songFrame=nextFrame;
}
document.querySelectorAll('[data-video]').forEach(button=>button.addEventListener('click',()=>{
  const {video,title,yandex}=button.dataset;
  document.querySelectorAll('[data-video]').forEach(other=>other.setAttribute('aria-pressed',String(other.dataset.video===video)));
  document.querySelector('#selected-song').textContent='Выбрано: '+title;
  songFrame.title='Плеер: '+title;
  songFrame.classList.remove('yandex-frame');
  document.querySelector('.music-help').textContent='Нажми ▶ в плеере. Если видео недоступно, включи фрагмент через Яндекс.';
  loadSongFrame('https://www.youtube.com/embed/'+video+'?playsinline=1&rel=0');
  document.querySelector('#song-yandex').href=yandex;
  document.querySelector('#song-youtube').href='https://www.youtube.com/watch?v='+video;
  document.querySelector('#music-player').hidden=false;
  document.querySelector('#music-player').scrollIntoView({block:'center'});
}));

document.querySelector('#yandex-preview').addEventListener('click',()=>{
  const link=new URL(document.querySelector('#song-yandex').href);
  const [,album,,track]=link.pathname.split('/').filter(Boolean);
  loadSongFrame('https://music.yandex.ru/iframe/#track/'+track+'/'+album);
  songFrame.classList.add('yandex-frame');
  document.querySelector('.music-help').textContent='Плеер Яндекс Музыки: фрагмент до 30 секунд. Нажми ▶ для воспроизведения.';
});

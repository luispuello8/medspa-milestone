// Ruby's suite video on the homepage (Build 344): one play button over the poster; the browser's own controls show while it plays.
// From the Shared Hub file, where it sat inline right after the video. Nothing is sent anywhere.
(()=>{const v=document.querySelector('#ruby video'),b=document.querySelector('#ruby .start');
v.controls=false;b.hidden=false;
const show=()=>{v.controls=true;b.hidden=true};
b.onclick=()=>{show();v.play().catch(show)};
v.onended=()=>{v.controls=false;b.hidden=false;v.load()};
v.addEventListener('error',()=>{v.controls=true;b.hidden=true});
})();

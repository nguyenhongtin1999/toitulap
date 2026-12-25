/* Canh lúc mở app. Màn hình khởi động chạy hoàn toàn bằng CSS nên hiện trước khi mã của app về. Nếu mã không về được (mạng rớt giữa chừng, hoặc mở
 * đúng lúc vừa có bản mới) thì phần báo lỗi của app cũng không có để chạy, và người dùng sẽ kẹt ở đó mãi. Thiếu một phần tệp còn tệ hơn: React gỡ cả
 * trang mà không báo gì, để lại màn hình trống. Đoạn mã dưới đây nằm ngay trong trang nên không cần tải thêm gì:
 * - Có dấu hiệu hỏng thì lặng lẽ hỏi lại máy chủ ba lần (0,9; 2,5; 4 giây). Mọi tệp của trang mới đều có đủ thì mới mở lại, nên thường chỉ mở lại một lần.
 *   Safari nhớ cả câu trả lời "không có tệp này", nên tệp nào bị báo thiếu thì tải thẳng từ máy chủ để thay câu trả lời cũ.
 * - Vẫn chưa được thì hiện bảng báo có nút, và cứ tám giây lại thử, trong hơn một phút. Có mạng lại hoặc người dùng quay lại app thì thử ngay.
 *   Kết nối treo thì bỏ sau 25 giây; tệp nào đã về thì lần sau không phải tải lại.
 * - Tự mở lại nhiều nhất hai lần trong hai phút, để lỗi nằm trong app không làm trang mở đi mở lại mãi.
 * App chạy được rồi thì gọi wakeLaunchGuard (lib/launch-theme.ts), từ đó đoạn mã chỉ còn canh trang rỗng. Trang không có màn hình khởi động (Quyền riêng
 * tư, Điều khoản) vẫn đọc được khi thiếu mã nên không đụng tới. */

/** Kiểu của bảng báo, trùng với .launch-help trong app/launch-screen.css. Phải viết riêng vì có lúc chính tệp kiểu dáng là tệp không tải được. */
const STYLE = `
#launch-guard{position:fixed;z-index:2001;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));left:16px;display:grid;gap:10px;max-width:398px;margin:0 auto;padding:22px 18px 18px;border-radius:30px;background:#fff;color:#15181f;box-shadow:0 16px 44px #4a35003d;font-family:var(--font-geist-sans,Geist),-apple-system,BlinkMacSystemFont,sans-serif;text-align:center;visibility:visible;animation:launch-guard .5s .12s cubic-bezier(.2,.9,.3,1) backwards;transition:transform .26s cubic-bezier(.5,0,.9,.5),opacity .2s .04s linear}
#launch-guard[data-closing]{transform:translateY(56px);opacity:0}
#launch-guard h1{margin:0;font-size:20px;font-weight:720;line-height:1.25;letter-spacing:-.025em}
#launch-guard p{margin:-2px auto 6px;max-width:300px;color:#565d6b;font-size:15.5px;line-height:1.45;text-wrap:balance;white-space:pre-line}
#launch-guard button{min-height:52px;padding:10px 18px;border:0;border-radius:17px;background:linear-gradient(180deg,#ffe04a,#ffc70f);box-shadow:inset 0 1px 0 #ffffffa6,0 8px 20px #ffbe003d;color:#201800;font-family:inherit;font-size:16.5px;font-weight:700}
#launch-guard button:disabled{opacity:.72}
#launch-guard button:focus-visible{outline:3px solid #15181f;outline-offset:2px}
html[data-launch~=dark] #launch-guard{background:#1b2442;color:#f3f5fb;box-shadow:inset 0 0 0 1px #303c60,0 16px 44px #00000080}
html[data-launch~=dark] #launch-guard p{color:#b4bed8}
html[data-launch~=dark] #launch-guard button:focus-visible{outline-color:#f3f5fb}
[data-spare] .launch-ghost{animation:none}
html[data-launch-bare]{background:#ffc71a}
html[data-launch-bare][data-launch~=dark]{background:#0d1329}
html[data-launch-bare] body>:not(#launch-guard):not([data-spare]){visibility:hidden}
@keyframes launch-guard{from{transform:translateY(46px);opacity:0}}
html[data-launch~=calm] #launch-guard{animation:none;transition:none}
@media (prefers-reduced-motion:reduce){#launch-guard{animation:none;transition:none}}
`;

/** Viết bằng cú pháp cũ để máy đời cũ cũng chạy được. w: cửa sổ, d: trang. */
const SCRIPT = `
(function(w,d){
var KEY="ttl-launch-retry",SLOW=9000,WAITS=[900,2500,4000],root=d.documentElement,panel=null,kind="",clock=0,again=0,rounds=0,awake=false,held=false,busy=false,bare=false,filled=false,spare=null,stop=null;
var SAY={offline:["Bạn đang mất mạng","Có mạng lại là app tự mở tiếp.","Thử lại"],broken:["Chưa tải được app","Mạng có thể vừa chập chờn.\\nBạn thử tải lại nhé.","Tải lại"],slow:["App mở lâu hơn thường lệ","Mạng có thể đang yếu.\\nBạn chờ thêm chút, hoặc tải lại.","Tải lại"]};
function covered(){var app=d.getElementById("root");return bare||!!d.querySelector(".launch")||!!app&&!app.firstChild}
function blank(){var app=d.getElementById("root");return app?!app.firstChild:![].some.call(d.body.children,function(node){return node!==panel&&!/^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT)$/.test(node.tagName)})}
function away(){return w.navigator.onLine===false}
function done(){return awake&&!bare}
function tries(){try{var note=(w.sessionStorage.getItem(KEY)||"").split(":");return Date.now()-note[1]<120000?+note[0]||0:0}catch(e){return 2}}
function part(name){return panel.querySelector(name)}
function dress(){if(d.getElementById("launch-guard-style"))return;var style=d.createElement("style");style.id="launch-guard-style";style.textContent=CSS;d.head.appendChild(style)}
function say(next){
if(done()||!covered())return;
if(!panel){dress();panel=d.createElement("section");panel.id="launch-guard";panel.setAttribute("role","alert");["h1","p","button"].forEach(function(name){panel.appendChild(d.createElement(name))});part("button").type="button";part("button").onclick=reopen;d.body.appendChild(panel);root.setAttribute("data-launch-held","")}
if(kind!==next){kind=next;part("h1").textContent=SAY[next][0];part("p").textContent=SAY[next][1]}
part("button").textContent=SAY[next][2];part("button").disabled=false;
}
function files(page){var seen={},list=[];(page.match(/[\\w.\\/-]*assets\\/[\\w.-]+\\.(?:js|css)/g)||[]).forEach(function(name){if(!seen[name]){seen[name]=1;list.push(new URL(name,w.location.href).href)}});return list}
function ask(address,mode){return w.fetch(address,{cache:mode,signal:stop?stop.signal:undefined})}
function get(address,mode){return ask(address,mode||"default").then(function(answer){if(answer.ok)return answer.arrayBuffer();if(mode)throw answer;return get(address,"reload")})}
function all(list){var at=0,bad=false;function next(){if(bad||at>=list.length)return Promise.resolve();return get(list[at++]).then(next,function(answer){bad=true;throw answer})}return Promise.all([next(),next(),next(),next(),next(),next()])}
function reopen(touch){
if(done())return;
if(panel&&touch){part("button").disabled=true;part("button").textContent="Đang thử lại…"}
if(busy)return;
busy=true;
stop=w.AbortController?new w.AbortController():null;
function cut(){if(stop)stop.abort()}
var late=setTimeout(cut,12000);
ask(w.location.href,"no-store").then(function(answer){if(!answer.ok)throw answer;return answer.text()}).then(function(page){clearTimeout(late);late=setTimeout(cut,25000);return all(files(page))}).then(function(){
clearTimeout(late);busy=false;if(done())return;
if(!touch&&tries()>1){say("broken");return}
try{w.sessionStorage.setItem(KEY,tries()+1+":"+Date.now())}catch(e){}
w.location.reload();
}).catch(function(){clearTimeout(late);busy=false;if(done())return;if(touch||panel||away()||rounds>=WAITS.length)say(away()?"offline":"broken");later()});
}
function later(){if(again||rounds>12||done())return;again=setTimeout(function(){again=0;if(d.hidden||away())later();else reopen()},WAITS[rounds]||8000);rounds++}
function fail(){if(done()||!covered())return;if(away())say("offline");else if(panel)say("broken");if(!busy)later()}
function strip(){if(bare)return;bare=true;dress();if(!root.hasAttribute("data-launch"))root.setAttribute("data-launch",root.getAttribute("data-theme")==="dark"?"dark":"light");root.setAttribute("data-launch-bare","");if(spare){spare.setAttribute("data-spare","");d.body.appendChild(spare)}fail()}
function unstyled(){if(covered()){spare=null;strip()}}
function look(){if(!blank())filled=true;else if(filled)strip()}
function ready(run){if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",run);else run()}
function ours(address){return String(address||"").indexOf(w.location.origin+"/")===0}
function onError(event){var node=event.target;if(!node||!node.tagName)return;if(node.tagName==="SCRIPT"&&ours(node.src))ready(fail);else if(node.tagName==="LINK"&&/stylesheet/.test(node.rel)&&ours(node.href))ready(unstyled)}
function onReject(event){if(/import|module|chunk/i.test(String(event.reason&&event.reason.message||event.reason)))ready(fail)}
function onBack(){if(panel&&kind!=="slow"&&!d.hidden&&!away())reopen(true)}
w.addEventListener("error",onError,true);w.addEventListener("unhandledrejection",onReject);w.addEventListener("online",onBack);d.addEventListener("visibilitychange",onBack);
clock=setTimeout(function(){if(!panel)say("slow")},SLOW);
w.__ttlLaunchWake=function(){
if(awake)return held;
awake=true;held=!!panel;clearTimeout(clock);
if(bare)return held;
clearTimeout(again);again=0;rounds=0;
w.removeEventListener("error",onError,true);w.removeEventListener("unhandledrejection",onReject);
if(panel){var leaving=panel;panel=null;kind="";leaving.setAttribute("data-closing","");root.removeAttribute("data-launch-held");setTimeout(function(){leaving.remove()},320)}
return held;
};
ready(function(){
if(!covered())return;
var launch=d.querySelector(".launch");spare=launch&&launch.cloneNode(true);look();
if(w.MutationObserver){var watch=new w.MutationObserver(look),app=d.getElementById("root");watch.observe(d.body,{childList:true});if(app)watch.observe(app,{childList:true})}
[].forEach.call(d.querySelectorAll("link[rel=stylesheet]"),function(link){var ok=!ours(link.href);try{ok=ok||!!link.sheet&&link.sheet.cssRules.length>0}catch(e){ok=true}if(!ok&&w.performance&&w.performance.getEntriesByName(link.href).length)unstyled()});
});
})(window,document)`;

const flat = (text: string) => text.trim().replace(/\n/g, '');
/** Đoạn mã đặt ở đầu trang của app chính và bản khách. Bản Android có sẵn mọi tệp trong máy nên không cần. */
export const LAUNCH_GUARD = flat(SCRIPT).replace('textContent=CSS', () => `textContent=${JSON.stringify(flat(STYLE))}`);

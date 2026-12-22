import assert from 'node:assert/strict';
import test from 'node:test';
import {healthWidgetSummary,nextWidgetRecipe,parseWidgetFuel,parseWidgetWeather,plainWidgetText,widgetDay,widgetFuelOverdue,widgetFuelReleases,widgetWeek} from '../lib/home-widgets.mjs';
import {filterRecipes} from '../lib/meal-os.mjs';

const at=Date.parse('2026-10-03T03:00:00Z');
const fuelHtml='<p>Xăng E5RON92: không cao hơn 26.569 đồng/lít;</p><p>Xăng E10RON95-III: không cao hơn 27.189 đồng/lít;</p><p>Dầu điêzen 0.05S: không cao hơn 29.717 đồng/lít;</p><p>Kể từ 15 giờ 00’ ngày 01 tháng 10 năm 2026.</p>';
const article='https://moit.gov.vn/tin-tuc/mot-so-thong-tin-dang-chu-y-ve-dieu-hanh-gia-xang-dau-ngay-1-10.html';
const vnDay=n=>widgetDay(new Date(Date.now()-n*86400000));
const fuelPage=(day,html=fuelHtml)=>html.replace('ngày 01 tháng 10 năm 2026',`ngày ${day.slice(8)} tháng ${day.slice(5,7)} năm ${day.slice(0,4)}`);
const listing=`<a href="https://example.com/tin-tuc/fake.html">Điều hành giá xăng dầu</a><a href="${article}">Một số thông tin về điều hành giá xăng dầu</a>`;
const weatherRaw={current:{time:at/1000,temperature_2m:29.4,weather_code:3,is_day:1,relative_humidity_2m:82},daily:{time:[Date.parse('2026-10-03T00:00:00+07:00')/1000],temperature_2m_max:[31.2],temperature_2m_min:[25.8]}};

test('widget dates follow Vietnam at midnight and calendar weeks cross month boundaries',()=>{
  assert.equal(widgetDay(new Date('2026-09-30T17:05:00Z')),'2026-10-01');
  const week=widgetWeek('2026-10-03');
  assert.equal(week[0].day,'2026-09-28');assert.equal(week[6].day,'2026-10-04');assert.equal(week[0].label,'T2');assert.equal(week[5].number,3);
});

test('health summary counts recorded water, eaten meals and journal days without including future or planned rows',()=>{
  const pantry={os:{water:[{day:'2026-09-26',ml:999},{day:'2026-09-30',ml:250},{day:'2026-10-03',ml:250},{day:'2026-10-03',ml:300},{day:'2026-10-04',ml:999}]},meals:[{day:'2026-10-03',status:'eaten'},{day:'2026-10-03',status:'planned'}]};
  const diary={entries:[{day:'2026-09-30'},{day:'2026-10-03'},{day:'2026-10-03'},{day:'2026-10-04'}]};
  const s=healthWidgetSummary(pantry,diary,'2026-10-03');
  assert.equal(s.days.length,7);assert.equal(s.totalWater,800);assert.equal(s.today.water,550);assert.equal(s.totalMeals,1);assert.equal(s.journalDays,2);assert.equal(s.recordedDays,2);
  const empty=healthWidgetSummary({meals:[]},{entries:[]},'2026-10-03');
  assert.equal(empty.totalWater,0);assert.equal(empty.today.meals,0);assert.equal(empty.recordedDays,0);
});

test('random meals exclude the current dish when another candidate exists, with bounded single and empty results',()=>{
  const rows=[{id:'a'},{id:'b'},{id:'c'}];
  assert.equal(nextWidgetRecipe(rows,'a',()=>0).id,'b');assert.equal(nextWidgetRecipe(rows,'b',()=>.9999).id,'c');
  assert.equal(nextWidgetRecipe([{id:'a'}],'a').id,'a');assert.equal(nextWidgetRecipe([],'a'),null);
});

test('food widget uses the existing ingredient, vegetarian, time and cost preferences',()=>{
  const rows=[{id:'ok',title:'Đậu hũ',subtitle:'',minutes:15,cost:20000,vegetarian:true,ingredients:[{name:'đậu hũ'}]},{id:'meat',title:'Gà',subtitle:'',minutes:15,cost:20000,vegetarian:false,ingredients:[{name:'gà'}]},{id:'expensive',title:'Rau',subtitle:'',minutes:15,cost:50000,vegetarian:true,ingredients:[{name:'rau'}]},{id:'slow',title:'Nấm',subtitle:'',minutes:45,cost:20000,vegetarian:true,ingredients:[{name:'nấm'}]}];
  const p={avoid:'',items:[],meals:[],os:{preferences:{vegetarian:true,minutes:20,budget:25000}}};
  assert.deepEqual(filterRecipes(rows,p).map(r=>r.id),['ok']);
  assert.equal(filterRecipes(rows,{...p,avoid:'đậu hũ'}).length,0);
});

test('weather validation rejects missing, out of range, unknown and future conditions',()=>{
  assert.equal(parseWidgetWeather(weatherRaw,at).temperature,29.4);
  assert.equal(parseWidgetWeather({...weatherRaw,current:{...weatherRaw.current,temperature_2m:null}},at),null);
  assert.equal(parseWidgetWeather({...weatherRaw,current:{...weatherRaw.current,weather_code:4}},at),null);
  assert.equal(parseWidgetWeather({...weatherRaw,current:{...weatherRaw.current,time:at/1000+3600}},at),null);
  assert.equal(parseWidgetWeather({...weatherRaw,daily:{...weatherRaw.daily,temperature_2m_max:[10],temperature_2m_min:[20]}},at),null);
  assert.equal(parseWidgetWeather({},at),null);
});

// Mỗi thẻ tin trên moit.gov.vn: liên kết ảnh, liên kết tiêu đề, ngày đăng, đoạn dẫn.
const card=(path,title,posted,lead='')=>`<article><a href="${path}"><img alt="${title}"></a><div><a href="${path}">${title}</a><span><i></i> ${posted}</span><p>${lead}</p></div></article>`;
const ky1012='/tin-tuc/thong-tin-ve-viec-dieu-hanh-gia-xang-dau-ngay-10-12-2026.html',ky1712='/tin-tuc/cong-thuong-cong-luan/mot-so-thong-tin-ve-viec-dieu-hanh-gia-xang-dau.html';
test('fuel listing selects HTTPS ministry releases and rejects external sources',()=>{
  assert.deepEqual(widgetFuelReleases([listing]).map(r=>r.url),[article]);
  assert.deepEqual(widgetFuelReleases(['<a href="https://moit.gov.vn.evil.test/tin-tuc/fake.html">Điều hành giá xăng dầu</a>','<a href="javascript:alert(1)">Điều hành giá xăng dầu</a>','<a href="/tin-tuc/a.html?next=x">Điều hành giá xăng dầu</a>','<a href="/tin-tuc/khac.html">Hội nghị ngành xăng dầu</a>']),[]);
});

test('a release posted in only one ministry section is still the newest one',()=>{
  // Đúng tình trạng ngày 23/12/2026: mục Thông báo dừng ở kỳ 10/12, kỳ 17/12 chỉ có ở Công Thương - Công luận.
  const notices=card('/tin-tuc/quyet-dinh-quy-binh-on.html','Quyết định về áp dụng biện pháp sử dụng Quỹ bình ổn giá xăng dầu','17/12/2026')+card(ky1012,'Thông tin về việc điều hành giá xăng dầu ngày 10/12/2026','10/12/2026');
  const press=card(ky1712,'Một số thông tin về việc điều hành giá xăng dầu','17/12/2026','Tại kỳ điều hành ngày 17/12/2026, liên Bộ quyết định giảm giá.')+card(ky1012,'Thông tin về việc điều hành giá xăng dầu ngày 10/12/2026','10/12/2026');
  const expected=[{url:'https://moit.gov.vn'+ky1712,day:'2026-12-17'},{url:'https://moit.gov.vn'+ky1012,day:'2026-12-10'}];
  assert.deepEqual(widgetFuelReleases([notices,press]),expected);assert.deepEqual(widgetFuelReleases([press,notices]),expected);
  // Thẻ không in ngày đăng thì lấy ngày trong tiêu đề; không có cả hai thì xếp cuối.
  assert.deepEqual(widgetFuelReleases(['<a href="/tin-tuc/x.html">Điều hành giá xăng dầu</a>'+`<a href="${ky1012}">Điều hành giá xăng dầu ngày 10/12/2026</a>`]).map(r=>r.day),['2026-12-10','']);
});

test('a reading older than one 7-day price period is flagged as possibly replaced',()=>{
  const from='2026-12-17T15:00:00+07:00';
  assert.equal(widgetFuelOverdue(from,Date.parse('2026-12-23T05:00:00+07:00')),false);
  assert.equal(widgetFuelOverdue(from,Date.parse('2026-12-24T17:00:00+07:00')),false,'kỳ mới công bố lúc 15 giờ, chờ thêm vài giờ');
  assert.equal(widgetFuelOverdue(from,Date.parse('2026-12-24T18:00:00+07:00')),true);
});

test('fuel parser preserves Vietnamese and accepts accented decomposed HTML, while requiring all prices and a valid effective date',()=>{
  assert.equal(plainWidgetText('Dầu điêzen'.normalize('NFD')),'Dầu điêzen');
  const s=parseWidgetFuel(fuelHtml.normalize('NFD'),article,at);
  assert.equal(s.effectiveAt,'2026-10-01T15:00:00+07:00');assert.deepEqual(s.prices.map(p=>p.price),[26569,27189,29717]);
  assert.equal(parseWidgetFuel(fuelHtml.replace('26.569','-26.569'),article,at),null);
  assert.equal(parseWidgetFuel(fuelHtml.replace('ngày 01 tháng 10','ngày 31 tháng 09'),article,at),null);
  assert.equal(parseWidgetFuel(fuelHtml,article,Date.parse('2026-09-30T00:00:00Z')),null);
  assert.equal(parseWidgetFuel('<p>Giá chưa công bố</p>',article,at),null);
  // Bảng giá thế giới ở cuối bài không được đọc nhầm; giá nằm trong bảng thì vẫn đọc cả trang.
  assert.deepEqual(parseWidgetFuel(fuelHtml+'<table><tr><td>Xăng E10RON95-III: không cao hơn 99.999 đồng/lít</td></tr></table>',article,at).prices.map(p=>p.price),[26569,27189,29717]);
  assert.deepEqual(parseWidgetFuel(`<table><tr><td>${fuelHtml}</td></tr></table>`,article,at).prices.map(p=>p.price),[26569,27189,29717]);
});

test('the ministry release of 17/12/2026 is read as published',()=>{
  const html=`<p>Giá bán xăng dầu của các nước lân cận: Việt Nam: không cao hơn 18.044 VNĐ/lít.</p><p>- Xăng sinh học: 0 đồng/lít;</p><p>- Dầu điêzen: 200 đồng/lít;</p><p>- Xăng E5RON92: không cao hơn 17.342 đồng/lít (giảm 586 đồng/lít so với giá bán tối đa hiện hành), thấp hơn xăng E10RON95-III 702 đồng/lít;</p><p>- Xăng E10RON95-III: không cao hơn 18.044 đồng/lít (giảm 689 đồng/lít);</p><p>- Dầu điêzen 0.05S: không cao hơn 22.188 đồng/lít (giảm 1.617 đồng/lít);</p><p>- Dầu madút 180CST 3.5S: không cao hơn 17.408 đồng/kg.</p><p>- Kể từ 15 giờ 00’ ngày 17 tháng 12 năm 2026, là thời điểm Bộ Công Thương công bố giá cơ sở.</p><table><tr><td>16/12/26</td></tr></table>`;
  const s=parseWidgetFuel(html,'https://moit.gov.vn'+ky1712,Date.parse('2026-12-23T05:00:00+07:00'));
  assert.equal(s.effectiveAt,'2026-12-17T15:00:00+07:00');assert.deepEqual(s.prices.map(p=>[p.id,p.price]),[['e5',17342],['e10',18044],['diesel',22188]]);
});

test('widget API returns live readings, caches checked times and uses explicit reference status when the upstream is offline',async()=>{
  const original=globalThis.fetch;
  let calls=0;
  globalThis.fetch=async input=>{
    calls++;const url=String(input);
    if(url.startsWith('https://api.open-meteo.com/v1/forecast?'))return Response.json({...weatherRaw,current:{...weatherRaw.current,time:Math.floor(Date.now()/1000)},daily:{...weatherRaw.daily,time:[Date.parse(widgetDay()+'T00:00:00+07:00')/1000]}});
    const r=new Response(url===article?fuelPage(vnDay(1)):listing);Object.defineProperty(r,'url',{value:url});return r;
  };
  try{
    const {handleWidgetsRequest}=await import('../server/widgets-data.ts?widget-api-success');
    const get=path=>handleWidgetsRequest(new Request('https://app.test/api/widgets/'+path));
    assert.equal((await get('weather?city=__proto__')).status,400);assert.equal((await get('weather?city=constructor')).status,400);assert.equal(calls,0);
    const w=await (await get('weather?city=can-tho')).json();assert.equal(w.status,'live');assert.equal(w.city,'Cần Thơ');assert.equal(w.temperature,29.4);
    await get('weather?city=can-tho');assert.equal(calls,1);
    const gas=await (await get('fuel')).json();assert.equal(gas.status,'live');assert.equal(gas.prices[0].price,26569);assert.equal(calls,4,'thời tiết, hai trang danh sách và một thông báo');
    const gas2=await (await get('fuel')).json();assert.equal(gas2.checkedAt,gas.checkedAt);assert.equal(calls,4);
    assert.equal((await handleWidgetsRequest(new Request('https://app.test/api/widgets/fuel',{method:'POST'}))).status,405);
    assert.equal((await get('unknown')).status,404);
    globalThis.fetch=async()=>{throw new Error('offline');};
    const offline=await import('../server/widgets-data.ts?widget-api-offline');
    const fallback=await (await offline.handleWidgetsRequest(new Request('https://app.test/api/widgets/fuel'))).json();
    assert.equal(fallback.status,'reference');assert.equal(fallback.checkedAt,null);assert.match(fallback.error,/tham khảo/);
    const unavailable=await offline.handleWidgetsRequest(new Request('https://app.test/api/widgets/weather?city=ha-noi'));assert.equal(unavailable.status,503);
  }finally{globalThis.fetch=original;}
});

test('the fuel API reads every ministry section, tries the next release when one cannot be read and never calls an old period live',async()=>{
  const original=globalThis.fetch,vn=day=>`${day.slice(8)}/${day.slice(5,7)}/${day.slice(0,4)}`;
  const fresh=vnDay(2),old=vnDay(9),freshPath='/tin-tuc/cong-thuong-cong-luan/ky-moi.html',oldPath='/tin-tuc/ky-cu.html';
  const press=card(freshPath,'Một số thông tin về việc điều hành giá xăng dầu',vn(fresh))+card(oldPath,'Thông tin về việc điều hành giá xăng dầu',vn(old)),notices=card(oldPath,'Thông tin về việc điều hành giá xăng dầu',vn(old));
  const pages={'/tin-tuc/cong-thuong-cong-luan':press,'/tin-tuc/thong-bao':notices,[freshPath]:fuelPage(fresh,fuelHtml.replace('27.189','18.044')),[oldPath]:fuelPage(old,fuelHtml.replace('27.189','18.733'))};
  const read=async(name,changes)=>{
    const site={...pages,...changes};
    globalThis.fetch=async input=>{const url=String(input),body=site[new URL(url).pathname],r=new Response(body??'',{status:body==null?500:200});Object.defineProperty(r,'url',{value:url});return r;};
    const {handleWidgetsRequest}=await import('../server/widgets-data.ts?fuel-'+name);
    const data=await (await handleWidgetsRequest(new Request('https://app.test/api/widgets/fuel'))).json();
    return [data.effectiveAt.slice(0,10),data.prices.find(p=>p.id==='e10').price,data.status,data.error];
  };
  try{
    assert.deepEqual(await read('both',{}),[fresh,18044,'live',undefined]);
    assert.deepEqual(await read('notices-down',{'/tin-tuc/thong-bao':null}),[fresh,18044,'live',undefined]);
    for(const [name,changes] of [['press-down',{'/tin-tuc/cong-thuong-cong-luan':null}],['release-down',{[freshPath]:null}],['release-without-price',{[freshPath]:'<p>Bộ Công Thương họp về giá xăng dầu.</p>'}]]){
      const [day,price,status,error]=await read(name,changes);
      assert.deepEqual([day,price,status],[old,18733,'cached'],name);assert.match(error,/có thể đã có kỳ mới/);
    }
    assert.equal((await read('all-down',{'/tin-tuc/cong-thuong-cong-luan':null,'/tin-tuc/thong-bao':null}))[2],'reference');
  }finally{globalThis.fetch=original;}
});

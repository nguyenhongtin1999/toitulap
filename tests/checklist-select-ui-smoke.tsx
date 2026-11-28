import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChecklistSelect,filterChecklistOptions,moveChecklistSelectFocus,type ChecklistSelectOption} from '../components/checklist-select';

const options:ChecklistSelectOption[]=[{value:'',label:'Ghi món của bạn'},{value:'egg',label:'Cơm trứng cà chua',description:'Khoảng 12 phút'},{value:'tofu',label:'Đậu hũ sốt cà & cơm',description:'Khoảng 18 phút'},{value:'gone',label:'Món không còn',disabled:true},{value:'fruit',label:'Sữa chua & trái cây',description:'Khoảng 5 phút'}];
const before=JSON.stringify(options);
assert.deepEqual(filterChecklistOptions(options,'Trứng CƠM').map(option=>option.value),['egg']);
assert.deepEqual(filterChecklistOptions(options,'dau hu 18').map(option=>option.value),['tofu']);
assert.deepEqual(filterChecklistOptions(options,'   ').map(option=>option.value),options.map(option=>option.value));
assert.equal(filterChecklistOptions(options,'món không tồn tại').length,0);
assert.equal(moveChecklistSelectFocus(options,'tofu','ArrowDown'),'fruit');
assert.equal(moveChecklistSelectFocus(options,'fruit','ArrowUp'),'tofu');
assert.equal(moveChecklistSelectFocus(options,'egg','Home'),'');
assert.equal(moveChecklistSelectFocus(options,'egg','End'),'fruit');
assert.equal(moveChecklistSelectFocus(options,'fruit','ArrowDown'),'fruit');
assert.equal(moveChecklistSelectFocus(options,'','ArrowUp'),'');
assert.equal(moveChecklistSelectFocus(options,'not-available','ArrowDown'),'');
assert.equal(moveChecklistSelectFocus(options.filter(option=>option.disabled),undefined,'Home'),undefined);
assert.equal(JSON.stringify(options),before);
let changes=0;
for(const value of ['', 'egg', 'deleted']){
 const html=renderToStaticMarkup(<ChecklistSelect label="Công thức" value={value} options={options} required onChange={()=>changes++}/>);
 const native=html.match(/<select\b[^>]*>/)![0];
 assert.ok(native.includes('hidden=""'));assert.ok(native.includes('aria-hidden="true"'));assert.ok(native.includes('tabindex="-1"'));assert.ok(native.includes('required=""'));
 assert.ok(html.includes('type="button"'));assert.ok(html.includes('aria-expanded="false"'));assert.ok(html.includes('aria-haspopup="listbox"'));assert.ok(html.includes('Bắt buộc chọn một mục.'));
 assert.ok(!html.includes('role="listbox"'));assert.ok(!html.includes('type="search"'));
 if(value==='egg')assert.ok(html.includes('Cơm trứng cà chua')&&html.includes('Khoảng 12 phút'));
 if(value==='deleted')assert.ok(html.includes('Mục đã chọn không còn trong danh sách')&&html.includes('role="status"'));
}
assert.equal(changes,0);
console.log('Checklist choices: Vietnamese search, keyboard focus without selection, disabled and stale options, hidden native validation and collapsed controls pass.');

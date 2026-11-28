import test from 'node:test';
import assert from 'node:assert/strict';
import { addHomeApp, DEFAULT_HOME_APPS, HOME_APPS_KEY, moveHomeApp, removeHomeApp, restoreHomeApps } from '../lib/home-apps.mjs';
import { normalizeRecords } from '../lib/account-data.mjs';

const allowed=[...DEFAULT_HOME_APPS,'focus','notes'];
test('Focus stays available but is omitted from the initial home layout',()=>{
  assert.ok(allowed.includes('focus'));
  assert.ok(!DEFAULT_HOME_APPS.includes('focus'));
  assert.deepEqual(restoreHomeApps(null,allowed),DEFAULT_HOME_APPS);
});
test('restoring a layout preserves chosen order, rejects unknown/duplicate ids and keeps an empty home',()=>{
  assert.deepEqual(restoreHomeApps('["notes","money","notes","missing",9]',allowed),['notes','money']);
  assert.deepEqual(restoreHomeApps('[]',allowed),[]);
  assert.deepEqual(restoreHomeApps('{bad',allowed),DEFAULT_HOME_APPS);
  assert.deepEqual(restoreHomeApps('{}',allowed),DEFAULT_HOME_APPS);
});
test('adding and removing shortcuts does not remove the app from the catalogue',()=>{
  const added=addHomeApp(['money'],'notes',allowed);
  assert.deepEqual(added,['money','notes']);
  assert.deepEqual(addHomeApp(added,'notes',allowed),added);
  assert.deepEqual(addHomeApp(added,'missing',allowed),added);
  assert.deepEqual(removeHomeApp(added,'money'),['notes']);
  assert.ok(allowed.includes('money'));
});
test('moving a shortcut retains every app exactly once and handles the ends of the grid',()=>{
  const before=['money','notes','meal','documents'];
  assert.deepEqual(moveHomeApp(before,'documents',0),['documents','money','notes','meal']);
  assert.deepEqual(moveHomeApp(before,'money',99),['notes','meal','documents','money']);
  assert.deepEqual(moveHomeApp(before,'notes',-4),['notes','money','meal','documents']);
  assert.deepEqual(moveHomeApp(before,'missing',1),before);
  assert.deepEqual(before,['money','notes','meal','documents']);
});
test('the saved home layout passes the existing guest/member data validation',()=>{
  const data={[HOME_APPS_KEY]:JSON.stringify(['notes','money'])};
  assert.deepEqual(normalizeRecords(data),data);
  assert.deepEqual(normalizeRecords({[HOME_APPS_KEY]:'[]'}),{[HOME_APPS_KEY]:'[]'});
  assert.deepEqual(normalizeRecords({[HOME_APPS_KEY]:'{}'}),{});
});

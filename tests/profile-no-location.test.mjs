import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {normalizeRecords} from '../lib/account-data.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('hồ sơ riêng không còn ô "Nơi sống" và không hiển thị vị trí',()=>{
 assert.doesNotMatch(read('components/private-profile.tsx'),/Nơi sống|location/);
 assert.doesNotMatch(read('components/profile-home.tsx'),/identity\.location|MapPin/);
});

test('bản ghi hồ sơ bỏ trường location trước khi lưu hoặc đồng bộ',()=>{
 const out=normalizeRecords({'ttl-os-user-profile':JSON.stringify({name:'An',bio:'',location:'Cần Thơ',avatar:'',avatarFrame:'none',cover:'aura'})});
 const profile=JSON.parse(out['ttl-os-user-profile']);
 assert.equal(profile.name,'An');
 assert.equal('location' in profile,false);
});

test('migration 0015 xoá location đã lưu, giữ hồ sơ ở dạng chuỗi',()=>{
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE account_data(account_id text primary key,data_json text not null default \'{}\',revision integer not null default 0,updated_at integer not null)');
 const profile=JSON.stringify({name:'An',bio:'Hi',location:'Cần Thơ',avatar:'',avatarFrame:'none',cover:'ocean'});
 db.prepare('INSERT INTO account_data VALUES(?,?,3,0)').run('a',JSON.stringify({'ttl-os-user-profile':profile,'ttl-os-completed':'[]'}));
 db.prepare('INSERT INTO account_data VALUES(?,?,1,0)').run('b',JSON.stringify({'ttl-os-completed':'[]'}));
 db.exec(read('drizzle/0015_strip_profile_location.sql'));
 const a=JSON.parse(db.prepare("SELECT data_json FROM account_data WHERE account_id='a'").get().data_json);
 assert.equal(typeof a['ttl-os-user-profile'],'string');
 assert.deepEqual(JSON.parse(a['ttl-os-user-profile']),{name:'An',bio:'Hi',avatar:'',avatarFrame:'none',cover:'ocean'});
 assert.equal(a['ttl-os-completed'],'[]');
 assert.deepEqual(JSON.parse(db.prepare("SELECT data_json FROM account_data WHERE account_id='b'").get().data_json),{'ttl-os-completed':'[]'});
 assert.equal(db.prepare("SELECT revision FROM account_data WHERE account_id='a'").get().revision,3);
});

'use client';
// Phần “Thành tích” của trang Tiến độ: huy hiệu sắp đạt, tám nhóm huy hiệu, sáu cấp cây đứng trên sáu bậc, kỷ lục cá nhân.
// Tất cả tính lại từ dữ liệu trong các sổ (lib/self-score.ts, lib/records.ts), trang này không lưu gì.
import { useMemo, useState } from 'react';
import { Bar, Head, Layer, Medal, Panel, Picture, RingPicture, Tile, order } from './progress-parts';
import { GROUP_LOOK, RECORD_LOOK, plantArt } from '../lib/progress-art';
import { keepUnits, levelNext, levelTag, nearBadges, recordNote, recordValue, sortRecords } from '../lib/progress-story';
import type { PersonalRecord } from '../lib/records';
import { BADGE_GROUPS, LEVELS, type Badge, type BadgeGroup, type levelOf } from '../lib/self-score';

const GROUPS = Object.keys(BADGE_GROUPS) as BadgeGroup[], NEAR = 12;
const percent = (badge: Badge) => badge.current / badge.target * 100;
const count = (badge: Badge) => `${badge.current.toLocaleString('vi-VN')}/${badge.target.toLocaleString('vi-VN')}`;

export function FeatsPart({ badges, level, records }: { badges: readonly Badge[]; level: ReturnType<typeof levelOf>; records: readonly PersonalRecord[] }) {
  const [open, setOpen] = useState<BadgeGroup | 'level' | null>(null);
  const near = useMemo(() => nearBadges(badges).slice(0, NEAR), [badges]), sorted = useMemo(() => sortRecords(records), [records]);
  const got = badges.filter(badge => badge.unlocked).length;
  const groups = GROUPS.map(key => { const all = badges.filter(badge => badge.group === key); return { key, all: all.length, got: all.filter(badge => badge.unlocked).length }; });
  return <>
    <Head note={`${got} trên ${badges.length} huy hiệu`} title="Thành tích" />
    {near.length > 0 && <><h3 className="tq-title" id="progress-near">Sắp đạt</h3>
      <ul className="td-near" aria-labelledby="progress-near">{near.map((badge, i) => <li key={badge.key} style={order(i)}><Medal badge={badge} bright size={44} /><strong>{badge.name}</strong><small>{keepUnits(badge.desc)}</small><Bar percent={percent(badge)} tone={GROUP_LOOK[badge.group].tone} /><span className="day-visually-hidden">{count(badge)}</span></li>)}</ul></>}
    <section className="tq-card" aria-labelledby="progress-groups"><header><div><h3 id="progress-groups">Huy hiệu theo nhóm</h3><p>{got ? `${got} cái đã có` : 'Điểm danh một thói quen là có cái đầu tiên'}</p></div></header>
      <div className="td-rings td-groups">{groups.map((group, i) => <button type="button" key={group.key} data-tone={GROUP_LOOK[group.key].tone} data-empty={!group.got || undefined} style={order(i)} aria-label={`${BADGE_GROUPS[group.key]}: ${group.got} trên ${group.all} huy hiệu`} onClick={() => setOpen(group.key)}>
        <RingPicture name={GROUP_LOOK[group.key].art} percent={group.got / group.all * 100} /><b>{group.got}<em>/{group.all}</em></b><small>{BADGE_GROUPS[group.key].replace('Học & đọc', 'Học')}</small>
      </button>)}</div></section>
    <button type="button" className="td-climb" data-part="level" aria-label={`${levelTag(level)}: ${level.level.name}. ${levelNext(level)} Xem sáu cấp`} onClick={() => setOpen('level')}>
      <span className="td-climb-words"><span className="tq-tag">{levelTag(level)}</span><strong>{level.level.name}</strong><small>{keepUnits(levelNext(level))}</small></span>
      <span className="td-steps" aria-hidden="true">{LEVELS.map((item, i) => <i key={item.name} data-state={i < level.index ? 'past' : i === level.index ? 'now' : 'next'} style={order(i)}><Layer name={i === level.index ? 'step-now' : 'step'} /><Picture name={plantArt(i)} size={i === level.index ? 78 : 58} /></i>)}</span>
    </button>
    <h3 className="tq-title" id="progress-records" data-part="records">Kỷ lục của bạn</h3>
    <ul className="td-best" aria-labelledby="progress-records">{sorted.map((record, i) => { const look = RECORD_LOOK[record.key], value = recordValue(record); return <li key={record.key} data-near={record.near || undefined} data-empty={!record.value || undefined} style={order(i)}>
      <Tile name={look?.art ?? 'trophy'} tone={look?.tone ?? 'yellow'} /><b>{record.value ? value.text : '–'}{record.value > 0 && value.unit && <em>{value.unit}</em>}{record.value > 0 && <span className="day-visually-hidden"> {record.unit}</span>}</b><strong>{look?.name ?? record.title}</strong><small>{keepUnits(recordNote(record))}</small>
    </li>; })}</ul>
    <p className="tq-note">Huy hiệu và kỷ lục tính lại từ dữ liệu đang có trong các sổ. Xoá dữ liệu thì mục liên quan cũng mất.</p>

    {open === 'level' ? <LevelPanel level={level} onClose={() => setOpen(null)} /> : open && <GroupPanel group={open} badges={badges.filter(badge => badge.group === open)} onClose={() => setOpen(null)} />}
  </>;
}

const close = (onClose: () => void) => <button type="button" className="tq-main" onClick={onClose}>Đóng</button>;

function GroupPanel({ group, badges, onClose }: { group: BadgeGroup; badges: readonly Badge[]; onClose: () => void }) {
  const look = GROUP_LOOK[group], got = badges.filter(badge => badge.unlocked), left = badges.filter(badge => !badge.unlocked).sort((a, b) => percent(b) - percent(a));
  return <Panel title={BADGE_GROUPS[group]} tone={look.tone} onClose={onClose} cover={{ art: look.art, tag: `${got.length} trên ${badges.length}`, note: got.length ? `${got.length} huy hiệu đã có` : 'Chưa có huy hiệu nào' }} footer={close(onClose)}>
    {got.length > 0 && <ul className="td-badges" aria-label="Đã có">{got.map(badge => <li key={badge.key}><Medal badge={badge} /><strong>{badge.name}</strong><small>{keepUnits(badge.desc)}</small></li>)}</ul>}
    {left.length > 0 && <><h4 className="td-sub">{got.length ? 'Chưa đạt' : 'Gần nhất đứng trước'}</h4><ul className="td-badges" aria-label="Chưa đạt">{left.map(badge => <li key={badge.key}><Medal badge={badge} /><strong>{badge.name}</strong><small>{keepUnits(badge.desc)}</small>{badge.target > 1 && badge.current > 0 && <><Bar percent={percent(badge)} tone={look.tone} /><small>{badge.target < 10_000 ? count(badge) : `Còn ${(badge.target - badge.current).toLocaleString('vi-VN')}`}</small></>}</li>)}</ul></>}
  </Panel>;
}

function LevelPanel({ level, onClose }: { level: ReturnType<typeof levelOf>; onClose: () => void }) {
  return <Panel title={level.level.name} tone="blue" onClose={onClose} cover={{ art: plantArt(level.index), tag: `${level.xp.toLocaleString('vi-VN')} lần điểm danh`, note: level.next ? keepUnits(`Còn ${level.toNext} lần nữa là ${level.next.name}`) : 'Cấp cao nhất' }} footer={close(onClose)}>
    <ol className="td-levels">{LEVELS.map((item, i) => { const state = i < level.index ? 'past' : i === level.index ? 'now' : 'next'; return <li key={item.name} data-state={state}><Tile name={plantArt(i)} tone={i <= level.index ? 'blue' : undefined} /><span><strong>{item.name}</strong><small>{item.desc}</small></span>{state === 'now' ? <b>Bạn ở đây</b> : <em>{item.min ? keepUnits(`${item.min} lần`) : 'Bắt đầu'}</em>}</li>; })}</ol>
    <p className="tq-note">Mỗi lần điểm danh thói quen hoặc đánh dấu một ngày thử thách là một lần.</p>
  </Panel>;
}

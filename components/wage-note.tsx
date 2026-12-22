'use client';
import { ExternalLink, TriangleAlert } from 'lucide-react';
import { WAGE_ZONES, WAGE_ZONE_LIST, type WageCheck } from '../lib/min-wage';

/** 25.500 → "25,5k", cùng kiểu người dùng gõ ở ô lương; các mức đều tròn trăm đồng. */
const k = (n: number) => `${String(n / 1000).replace('.', ',')}k`;
/** Lời nhắc lương giờ thấp hơn mức tối thiểu vùng. `lines` thay tiêu đề khi nhắc chung cho nhiều nơi làm. */
export function WageNote({ check, lines }: { check: WageCheck; lines?: string[] }) {
  const titles = lines ?? [check.title], mark = titles.length === 1;
  return <div className="wage-note">
    <div role="status">{titles.map((title, i) => <p key={i} className="wage-note-title"><TriangleAlert size={17} aria-hidden="true" /><strong>{title}</strong></p>)}</div>
    <table><caption>Lương giờ tối thiểu theo vùng, nghìn đồng</caption>
      <thead><tr><th scope="col">Vùng</th>{WAGE_ZONES.map(zone => <th scope="col" key={zone}>{zone}</th>)}</tr></thead>
      <tbody>{check.rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{row.hourly.map((min, i) => <td key={WAGE_ZONES[i]} data-below={mark && row.below[i] || undefined}>{k(min)}</td>)}</tr>)}</tbody>
    </table>
    <p className="wage-note-foot">Mức mỗi giờ khi làm theo hợp đồng lao động.</p>
    <a href={WAGE_ZONE_LIST} target="_blank" rel="noreferrer">Xem chỗ làm thuộc vùng nào<ExternalLink size={15} aria-hidden="true" /></a>
  </div>;
}

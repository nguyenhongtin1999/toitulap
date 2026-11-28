'use client';
import {Archive,ArrowUpRight} from 'lucide-react';
import type {MovingBox} from '../lib/moving';
import {MOVING_BOX_STATES} from '../lib/moving-boxes.mjs';
export function MovingBoxCard({box,onOpen}:{box:MovingBox;onOpen:()=>void}){return <button type="button" className="wc-run-card" onClick={onOpen}><span className="wc-run-mark"><Archive size={25}/></span><span className="wc-card-copy"><small>HỘP CHUYỂN PHÒNG</small><strong>{box.name}</strong><span>{MOVING_BOX_STATES[box.state]}</span><span>{box.destination||'Chưa ghi nơi sẽ đặt'}</span></span><ArrowUpRight size={17}/></button>;}

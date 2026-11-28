'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {readIncidentActions, saveIncidentAction} from '../lib/incident-action-repository';
import {incidentActionKey, type IncidentActionCommand, type IncidentActionDefinition, type IncidentActionRecords} from '../lib/incident-action-types';

export function useIncidentActions(owner: string, ready: boolean) {
  const [state, setState] = useState<{owner: string; records: IncidentActionRecords}>({owner: '', records: {}});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const records = useRef<IncidentActionRecords>({});
  const identity = useRef({owner, active: true, records: {} as IncidentActionRecords});
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const pending = useRef(0);
  const channel = useRef<BroadcastChannel | null>(null);
  const reload = useCallback(async () => {
    const context = identity.current;
    if (!ready) return;
    try {
      const loaded = await readIncidentActions(owner);
      if (identity.current !== context || !context.active) return;
      context.records = loaded; records.current = loaded; setState({owner, records: loaded}); setError('');
    } catch (cause) {if (identity.current === context && context.active) setError((cause as Error).message);}
  }, [owner, ready]);
  useEffect(() => {
    const context = {owner, active: true, records: {} as IncidentActionRecords}; identity.current = context; records.current = {};
    setState({owner: '', records: {}}); setError('');
    void reload();
    const changed = (event: Event) => {if ((event as CustomEvent).detail?.owner === owner && pending.current === 0) void reload();};
    const storage = (event: StorageEvent) => {if (event.key === 'ttl-incident-actions-v1:' + encodeURIComponent(owner) && pending.current === 0) void reload();};
    window.addEventListener('ttl-incident-actions-change', changed); window.addEventListener('storage', storage);
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('ttl-incident-actions-v1');
      channel.current.onmessage = event => {if (event.data?.owner === owner && pending.current === 0) void reload();};
    }
    return () => {context.active = false; window.removeEventListener('ttl-incident-actions-change', changed); window.removeEventListener('storage', storage); channel.current?.close(); channel.current = null;};
  }, [owner, reload]);

  const execute = (definition: IncidentActionDefinition, action: Omit<IncidentActionCommand, 'id'>) => {
    const context = identity.current;
    if (!ready || state.owner !== owner || !context.active) {setError('Tiến độ đang được mở. Bạn có thể xem hướng dẫn và trợ giúp trước.'); return Promise.resolve(false);}
    const command: IncidentActionCommand = {...action, id: typeof crypto?.randomUUID === 'function' ? crypto.randomUUID() : 'action-' + Date.now() + '-' + Math.random().toString(36).slice(2)};
    pending.current++; setSaving(true);
    const run = async () => {
      try {
        const key = incidentActionKey(definition.incidentId, definition.caseId);
        const next = await saveIncidentAction(owner, definition, command, context.records[key]?.revision || 0);
        context.records = next;
        if (identity.current !== context || !context.active) return true;
        records.current = next; setState({owner, records: next}); setError('');
        window.dispatchEvent(new CustomEvent('ttl-incident-actions-change', {detail: {owner}}));
        channel.current?.postMessage({owner});
        return true;
      } catch (cause) {if (identity.current === context && context.active) setError((cause as Error).message); return false;}
      finally {pending.current--; if (identity.current === context && context.active) setSaving(pending.current > 0);}
    };
    const result = queue.current.then(run, run); queue.current = result;
    return result;
  };
  return {records: state.owner === owner ? state.records : {}, ready: ready && state.owner === owner, error, saving, execute, reload, settle: () => queue.current};
}

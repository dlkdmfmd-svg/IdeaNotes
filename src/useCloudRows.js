import { useCallback, useEffect, useRef, useState } from 'react';

export async function checked(request) {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

// Catalog монтируется заново для каждого UUID. Запоздалое чтение
// не должно отменять результат более свежего запроса или записи.
export function useCloudRows(uid, read) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('loading');
  const version = useRef(0);
  const refresh = useCallback(async () => {
    const ticket = ++version.current;
    try {
      const result = await read(uid);
      if (ticket === version.current) {
        setRows(result);
        setStatus('ready');
      }
    } catch {
      if (ticket === version.current) {
        setStatus(prev => prev === 'ready' ? 'stale' : prev === 'stale' ? prev : 'error');
      }
    }
  }, [uid, read]);

  useEffect(() => {
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      version.current++;
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  function change(update) {
    version.current++;
    setRows(update);
  }
  return { rows, status, change, refresh };
}

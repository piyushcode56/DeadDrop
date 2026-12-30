// Load data from the API: const { data, error, reload } = useFetch('/files')
import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

export function useFetch(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      setData((await api.get(url)).data);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  }, [url]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, reload };
}

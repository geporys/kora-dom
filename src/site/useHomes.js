import { useEffect, useState } from 'react';
import axios from 'axios';

// REACT_APP_HOMES_URL lets a local build preview a new house list before it is published.
export const HOMES_URL =
  process.env.REACT_APP_HOMES_URL ||
  'https://storage.yandexcloud.net/for-projects/kora-dom/home.json';

// The catalogue lives in the cloud, so houses change without a rebuild.
const useHomes = () => {
  const [homes, setHomes] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    axios
      .get(HOMES_URL)
      .then((response) => setHomes(Array.isArray(response.data) ? response.data : []))
      .catch(() => setFailed(true));
  }, []);

  return { homes, failed };
};

export default useHomes;

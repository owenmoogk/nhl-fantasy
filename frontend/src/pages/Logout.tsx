import { apiPost, forgetCsrfToken } from '@api/client';
import type { Me } from '@api/types';
import { paths } from '@global/paths';
import { useSession } from '@global/session';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/** The navbar's Logout link: log out, then go home. */
export default function Logout() {
  const { setMe } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    apiPost<Me>('/api/auth/logout', {})
      .then(setMe, (error: unknown) => console.error(error))
      .finally(() => {
        forgetCsrfToken(); // Django rotates it on logout
        void navigate(paths.home, { replace: true });
      });
  }, [navigate, setMe]);

  return null;
}

import { ApiError, apiPost, forgetCsrfToken } from '@api/client';
import type { Me } from '@api/types';
import type { Field } from '@components/DjangoForm';
import { FormAsBareTableRows } from '@components/DjangoForm';
import { paths } from '@global/paths';
import { useSession } from '@global/session';
import type { SyntheticEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const fields: Field[] = [
  {
    name: 'username',
    label: 'Username',
    type: 'text',
    maxLength: 150,
    autoCapitalize: 'none',
    autoComplete: 'username',
    autoFocus: true,
    required: true,
    helpText:
      'Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.',
  },
  {
    name: 'password1',
    label: 'Password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
  },
  {
    name: 'password2',
    label: 'Password confirmation',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
    helpText: 'Enter the same password as before, for verification.',
  },
];

export default function Register() {
  const { setMe } = useSession();
  const navigate = useNavigate();
  const [error, setError] = useState('');

  function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const form = event.currentTarget;
    apiPost<Me>('/api/auth/register', new FormData(form)).then(
      (me) => {
        forgetCsrfToken(); // Django rotates it on login
        setMe(me);
        void navigate(paths.homeAlias);
      },
      (err: unknown) => {
        console.error(err);
        // Django re-rendered an empty form with the error above it.
        setError(err instanceof ApiError ? err.message : String(err));
        form.reset();
      }
    );
  }

  return (
    <>
      <h2>Register</h2>
      <p>{error}</p>
      <form method="post" onSubmit={submit}>
        <FormAsBareTableRows fields={fields} />
        <input type="submit" value="Register" />
      </form>

      <Link to={paths.login}>Back to login</Link>
    </>
  );
}

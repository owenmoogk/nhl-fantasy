import { ApiError, apiPost, forgetCsrfToken } from '@api/client';
import type { FormErrors, Me } from '@api/types';
import type { Field } from '@components/DjangoForm';
import { FormAsP } from '@components/DjangoForm';
import { afterLoginPath, paths } from '@global/paths';
import { useSession } from '@global/session';
import type { SyntheticEvent } from 'react';
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const fields: Field[] = [
  {
    name: 'username',
    label: 'Username',
    type: 'text',
    autoFocus: true,
    autoCapitalize: 'none',
    autoComplete: 'username',
    maxLength: 150,
    required: true,
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
    required: true,
  },
];

export default function Login() {
  const { setMe } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  const [errors, setErrors] = useState<FormErrors>({});

  function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const form = event.currentTarget;
    apiPost<Me>('/api/auth/login', new FormData(form)).then(
      (me) => {
        forgetCsrfToken(); // Django rotates it on login
        setMe(me);
        void navigate(afterLoginPath(location.search));
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.body.errors) {
          setErrors(error.body.errors as FormErrors);
          // Django re-rendered the form with the username kept and the password empty.
          (form.elements.namedItem('password') as HTMLInputElement).value = '';
        } else {
          console.error(error);
        }
      }
    );
  }

  return (
    <>
      <h2>Login</h2>

      <form method="post" onSubmit={submit}>
        <FormAsP fields={fields} errors={errors} />
        <input type="submit" value="Login" />
      </form>
      <br />
      <button>
        <Link to={paths.register}>Register</Link>
      </button>
    </>
  );
}

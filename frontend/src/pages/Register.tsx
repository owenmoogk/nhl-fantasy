import { ApiError, apiPost, forgetCsrfToken } from '@api/client';
import type { FormErrors, Me } from '@api/types';
import type { Field } from '@components/DjangoForm';
import { ErrorList, FormAsBareTableRows } from '@components/DjangoForm';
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
  const [errors, setErrors] = useState<string[]>([]);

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
        // Django's messages for every field (e.g. "A user with that username already
        // exists."), shown above the form. The username stays; the passwords are cleared.
        const body = err instanceof ApiError ? err.body : {};
        const fieldErrors = body.errors as FormErrors | undefined;
        setErrors(
          fieldErrors
            ? Object.values(fieldErrors).flatMap((messages) => messages ?? [])
            : [err instanceof ApiError ? err.message : 'Something went wrong']
        );
        for (const name of ['password1', 'password2']) {
          (form.elements.namedItem(name) as HTMLInputElement).value = '';
        }
      }
    );
  }

  return (
    <>
      <h2>Register</h2>
      <ErrorList errors={errors} nonfield />
      <form method="post" onSubmit={submit}>
        <FormAsBareTableRows fields={fields} />
        <input type="submit" value="Register" />
      </form>

      <Link to={paths.login}>Back to login</Link>
    </>
  );
}

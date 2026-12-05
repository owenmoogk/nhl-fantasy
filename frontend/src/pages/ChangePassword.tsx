import { ApiError, apiPost } from '@api/client';
import type { FormErrors } from '@api/types';
import type { Field } from '@components/DjangoForm';
import { FormAsTableRows } from '@components/DjangoForm';
import { paths } from '@global/paths';
import { useApiData } from '@global/useApiData';
import type { SyntheticEvent } from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const fields: Field[] = [
  {
    name: 'old_password',
    label: 'Old password',
    type: 'password',
    autoComplete: 'current-password',
    autoFocus: true,
    required: true,
  },
  {
    name: 'new_password1',
    label: 'New password',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
  },
  {
    name: 'new_password2',
    label: 'New password confirmation',
    type: 'password',
    autoComplete: 'new-password',
    required: true,
  },
];

export default function ChangePassword() {
  const navigate = useNavigate();
  // Login required, as before; /api/account is a cheap login-required call to check it.
  const { data } = useApiData('/api/account');
  const [errors, setErrors] = useState<FormErrors>({});

  if (!data) return null;

  function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const form = event.currentTarget;
    apiPost('/api/account/password', new FormData(form)).then(
      () => void navigate(paths.homeAlias),
      (error: unknown) => {
        if (error instanceof ApiError && error.body.errors) {
          setErrors(error.body.errors as FormErrors);
          // Django re-rendered the form with the errors and empty password fields.
          form.reset();
        } else {
          console.error(error);
        }
      }
    );
  }

  return (
    <form method="POST" onSubmit={submit}>
      <table>
        <FormAsTableRows fields={fields} errors={errors} />
      </table>
      <button type="submit">Save changes</button>
    </form>
  );
}

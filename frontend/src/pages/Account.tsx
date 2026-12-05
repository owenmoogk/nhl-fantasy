import { ApiError, apiPost } from '@api/client';
import type { AccountResponse, FormErrors, Me } from '@api/types';
import type { Field } from '@components/DjangoForm';
import { FormAsP } from '@components/DjangoForm';
import { paths } from '@global/paths';
import { useSession } from '@global/session';
import { useApiData } from '@global/useApiData';
import type { SyntheticEvent } from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

const usernameHelp =
  'Required. 150 characters or fewer. Letters, digits and @/./+/-/_ only.';

function accountFields(account: AccountResponse): Field[] {
  return [
    {
      name: 'username',
      label: 'Username',
      type: 'text',
      defaultValue: account.username,
      maxLength: 150,
      required: true,
      helpText: usernameHelp,
    },
    {
      name: 'email',
      label: 'Email address',
      type: 'email',
      defaultValue: account.email,
      maxLength: 254,
    },
    {
      name: 'first_name',
      label: 'First name',
      type: 'text',
      defaultValue: account.first_name,
      maxLength: 150,
    },
    {
      name: 'last_name',
      label: 'Last name',
      type: 'text',
      defaultValue: account.last_name,
      maxLength: 150,
    },
  ];
}

export default function Account() {
  const { setMe } = useSession();
  const navigate = useNavigate();
  const { data, version } = useApiData<AccountResponse>('/api/account');
  const [errors, setErrors] = useState<FormErrors>({});

  if (!data) return null;

  function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    apiPost<Me>('/api/account', new FormData(event.currentTarget)).then(
      (me) => {
        setMe(me);
        void navigate(paths.homeAlias);
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.body.errors) {
          setErrors(error.body.errors as FormErrors);
        } else {
          console.error(error);
        }
      }
    );
  }

  return (
    <>
      <form method="POST" onSubmit={submit} key={version}>
        <FormAsP fields={accountFields(data)} errors={errors} />
        <button type="submit">Submit</button>
      </form>
      <br />
      <Link to={paths.changePassword}>
        <button>Change Password</button>
      </Link>
    </>
  );
}

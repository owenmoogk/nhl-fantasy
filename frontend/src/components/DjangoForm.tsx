/**
 * The markup Django's form rendering produced ({{ form.as_p }}, {{ form.as_table }}),
 * so the pages keep the same look now that the forms are drawn here.
 */
import type { FormErrors } from '@api/types';
import type { InputHTMLAttributes } from 'react';
import { Fragment } from 'react';

export interface Field extends InputHTMLAttributes<HTMLInputElement> {
  name: string;
  label: string;
  helpText?: string;
}

/** <ul class="errorlist">, as Django printed field (or, with nonfield, form) errors. */
export function ErrorList({
  errors,
  nonfield = false,
}: {
  errors: string[] | undefined;
  nonfield?: boolean;
}) {
  if (!errors?.length) return null;
  return (
    <ul className={nonfield ? 'errorlist nonfield' : 'errorlist'}>
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
}

function Input(field: Field) {
  const attrs: InputHTMLAttributes<HTMLInputElement> = Object.fromEntries(
    Object.entries(field).filter(
      ([key]) => key !== 'label' && key !== 'helpText'
    )
  );
  return <input id={`id_${field.name}`} {...attrs} />;
}

/** {{ form.as_p }} */
export function FormAsP({
  fields,
  errors = {},
}: {
  fields: Field[];
  errors?: FormErrors;
}) {
  return (
    <>
      <ErrorList errors={errors.__all__} nonfield />
      {fields.map((field) => (
        <Fragment key={field.name}>
          <ErrorList errors={errors[field.name]} />
          <p>
            <label htmlFor={`id_${field.name}`}>{field.label}:</label>{' '}
            <Input {...field} />
            {field.helpText && (
              <>
                {' '}
                <span className="helptext">{field.helpText}</span>
              </>
            )}
          </p>
        </Fragment>
      ))}
    </>
  );
}

/** {{ form.as_table }}, inside the <table> the template wrapped it in. */
export function FormAsTableRows({
  fields,
  errors = {},
}: {
  fields: Field[];
  errors?: FormErrors;
}) {
  return (
    <tbody>
      {errors.__all__?.length ? (
        <tr>
          <td colSpan={2}>
            <ErrorList errors={errors.__all__} nonfield />
          </td>
        </tr>
      ) : null}
      {fields.map((field) => (
        <tr key={field.name}>
          <th>
            <label htmlFor={`id_${field.name}`}>{field.label}:</label>
          </th>
          <td>
            <ErrorList errors={errors[field.name]} />
            <Input {...field} />
            {field.helpText && (
              <>
                <br />
                <span className="helptext">{field.helpText}</span>
              </>
            )}
          </td>
        </tr>
      ))}
    </tbody>
  );
}

/** Labels, inputs and help text inline, with no table (the register page's layout). */
export function FormAsBareTableRows({ fields }: { fields: Field[] }) {
  return (
    <>
      {fields.map((field) => (
        <Fragment key={field.name}>
          <label htmlFor={`id_${field.name}`}>{field.label}:</label>
          <Input {...field} />
          {field.helpText && (
            <>
              <br />
              <span className="helptext">{field.helpText}</span>
            </>
          )}{' '}
        </Fragment>
      ))}
    </>
  );
}

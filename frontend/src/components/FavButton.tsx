import { apiPost } from '@api/client';
import type { SyntheticEvent } from 'react';

type Props = { starred: boolean; onChange: () => void } & (
  | { objectType: 'team'; abbreviation: string }
  | { objectType: 'player' | 'goalie'; id: number }
);

/** Star / unstar a team, player or goalie (POSTs to /api/favorites). */
export default function FavButton(props: Props) {
  const { starred, onChange, objectType } = props;

  function submit(event: SyntheticEvent<HTMLFormElement, SubmitEvent>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    // The clicked submit button's name ("star" / "unstar") tells the server which.
    const submitter = event.nativeEvent.submitter;
    if (submitter instanceof HTMLInputElement) {
      fields.append(submitter.name, submitter.value);
    }
    apiPost('/api/favorites', fields).then(onChange, (error: unknown) => {
      console.error(error);
      onChange();
    });
  }

  return (
    <form method="POST" onSubmit={submit}>
      {props.objectType === 'team' ? (
        <input
          type="text"
          value={props.abbreviation}
          name="abbreviation"
          style={{ display: 'none' }}
          readOnly
        />
      ) : (
        <input
          type="text"
          value={props.id}
          name="id"
          style={{ display: 'none' }}
          readOnly
        />
      )}
      <input
        type="text"
        value={objectType}
        name="objectType"
        style={{ display: 'none' }}
        readOnly
      />
      {starred ? (
        <input type="submit" value="Un-star" name="unstar" />
      ) : (
        <input type="submit" value="Favorite" name="star" />
      )}
    </form>
  );
}

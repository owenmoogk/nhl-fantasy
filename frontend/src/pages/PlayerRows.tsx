import type { Goalie, Player } from '@api/types';
import FavButton from '@components/FavButton';
import { paths } from '@global/paths';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

/** The players table rows shared by the team page and the dashboard. */
export function PlayerRows({
  players,
  onChange,
}: {
  players: Player[];
  onChange: () => void;
}) {
  return players.map((player) => (
    <tr key={player.id}>
      <td>
        <Link to={paths.player(player.id)}>
          {player.firstName} {player.lastName}
        </Link>
      </td>
      <td>{player.goals}</td>
      <td>{player.assists}</td>
      <td>{player.points}</td>
      <td>{player.shots}</td>
      <td>
        <FavButton
          objectType="player"
          id={player.id}
          starred={player.starred}
          onChange={onChange}
        />
      </td>
    </tr>
  ));
}

/** The goalies list (a link and a button each) shared by the team page and the dashboard. */
export function GoalieList({
  goalies,
  onChange,
}: {
  goalies: Goalie[];
  onChange: () => void;
}) {
  return goalies.map((goalie) => (
    <Fragment key={goalie.id}>
      <Link to={paths.player(goalie.id)}>
        {goalie.firstName} {goalie.lastName}
      </Link>
      <FavButton
        objectType="goalie"
        id={goalie.id}
        starred={goalie.starred}
        onChange={onChange}
      />
      <br />
    </Fragment>
  ));
}

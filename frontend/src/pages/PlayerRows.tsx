import type { Goalie, Player } from '@api/types';
import FavButton from '@components/FavButton';
import { paths } from '@global/paths';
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

/** The goalies table (header and rows) shared by the team page and the dashboard. */
export function GoalieTable({
  goalies,
  onChange,
}: {
  goalies: Goalie[];
  onChange: () => void;
}) {
  return (
    <table>
      <tbody>
        <tr>
          <th>Goalie</th>
          <th>Games</th>
          <th>Wins</th>
          <th>Losses</th>
          <th>OT</th>
          <th>Saves</th>
          <th>Save %</th>
          <th>GAA</th>
          <th>Shutouts</th>
        </tr>
        {goalies.map((goalie) => (
          <tr key={goalie.id}>
            <td>
              <Link to={paths.player(goalie.id)}>
                {goalie.firstName} {goalie.lastName}
              </Link>
            </td>
            <td>{goalie.games}</td>
            <td>{goalie.wins}</td>
            <td>{goalie.losses}</td>
            <td>{goalie.ot}</td>
            <td>{goalie.saves}</td>
            {/* Stored as e.g. "0.91458000000000"; shown the usual way, .915 */}
            <td>
              {Number(goalie.savePercentage).toFixed(3).replace(/^0/, '')}
            </td>
            <td>{goalie.goalAgainstAverage}</td>
            <td>{goalie.shutouts}</td>
            <td>
              <FavButton
                objectType="goalie"
                id={goalie.id}
                starred={goalie.starred}
                onChange={onChange}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

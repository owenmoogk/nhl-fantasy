import type { Team } from '@api/types';
import FavButton from '@components/FavButton';
import { paths } from '@global/paths';
import { Link } from 'react-router-dom';

/**
 * The teams table (header and rows) used by the Teams page, the dashboard (starred teams
 * only) and the team page (just that team, whose name then isn't a link to itself).
 */
export default function TeamTable({
  teams,
  onChange,
  linkNames = true,
}: {
  teams: Team[];
  onChange: () => void;
  linkNames?: boolean;
}) {
  return (
    <table>
      <tbody>
        <tr>
          <th>Team</th>
          <th>Wins</th>
          <th>Losses</th>
          <th>OT</th>
          <th>Points</th>
        </tr>
        {teams.map((team) => (
          <tr key={team.abbreviation}>
            <td>
              {linkNames ? (
                <Link to={paths.team(team.abbreviation)}>{team.name}</Link>
              ) : (
                team.name
              )}
            </td>
            <td>{team.wins}</td>
            <td>{team.losses}</td>
            <td>{team.ot}</td>
            <td>{team.pts}</td>
            <td>
              <FavButton
                objectType="team"
                abbreviation={team.abbreviation}
                starred={team.starred}
                onChange={onChange}
              />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

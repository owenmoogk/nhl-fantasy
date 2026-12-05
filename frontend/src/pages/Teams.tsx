import type { TeamsResponse } from '@api/types';
import FavButton from '@components/FavButton';
import { paths } from '@global/paths';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';
import { Link } from 'react-router-dom';

export default function Teams() {
  const { data, reload, version } = useApiData<TeamsResponse>('/api/teams');
  useSortTable();
  if (!data) return null;

  return (
    <div id="allTeams">
      <table key={version}>
        <tbody>
          <tr>
            <th>Team</th>
            <th>Wins</th>
            <th>Losses</th>
            <th>Ties</th>
            <th>Points</th>
            <th />
          </tr>
          {data.teams.map((team) => (
            <tr key={team.abbreviation}>
              <td>
                <Link to={paths.team(team.abbreviation)}>
                  {team.abbreviation}
                </Link>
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
                  onChange={reload}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

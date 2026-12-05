import type { DashboardResponse } from '@api/types';
import FavButton from '@components/FavButton';
import { useSortTable } from '@global/sortTable';
import { paths } from '@global/paths';
import { useApiData } from '@global/useApiData';
import { Link } from 'react-router-dom';

import { GoalieList, PlayerRows } from './PlayerRows';

export default function Dashboard() {
  const { data, reload, version } =
    useApiData<DashboardResponse>('/api/dashboard');
  useSortTable();
  if (!data) return null;

  return (
    <div id="dashboard">
      <h3>Teams</h3>
      <table id="team-table" key={`teams-${version}`}>
        <tbody>
          <tr>
            <th>Team</th>
            <th>Abb</th>
            <th>Wins</th>
            <th>Losses</th>
            <th>Ties</th>
            <th>Points</th>
            <th />
          </tr>
          {data.teams.map((team) => (
            <tr key={team.abbreviation}>
              <td>
                <Link to={paths.team(team.abbreviation)}>{team.name}</Link>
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
      <h3>Players</h3>
      <table id="player-table" key={`players-${version}`}>
        <tbody>
          <tr>
            <th>Player</th>
            <th>Goals</th>
            <th>Assists</th>
            <th>Points</th>
            <th>Shots</th>
          </tr>
          <PlayerRows players={data.players} onChange={reload} />
        </tbody>
      </table>
      <h3>Goalies</h3>
      <GoalieList goalies={data.goalies} onChange={reload} />
    </div>
  );
}

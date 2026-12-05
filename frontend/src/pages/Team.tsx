import type { TeamResponse } from '@api/types';
import FavButton from '@components/FavButton';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';
import { useParams } from 'react-router-dom';

import { GoalieList, PlayerRows } from './PlayerRows';

export default function Team() {
  const { teamId = '' } = useParams();
  const { data, error, reload, version } = useApiData<TeamResponse>(
    `/api/teams/${encodeURIComponent(teamId)}`
  );
  useSortTable();

  if (error) return <p>{error}</p>;
  if (!data) return null;
  const { team, players, goalies } = data;

  return (
    <>
      <table key={`team-${version}`}>
        <tbody>
          <tr>
            <th>Team</th>
            <th>Abbreviation</th>
            <th>Wins</th>
            <th>Losses</th>
            <th>Ties</th>
            <th>Un-star</th>
          </tr>
          <tr>
            <td>{team.name}</td>
            <td>{team.abbreviation}</td>
            <td>{team.wins}</td>
            <td>{team.losses}</td>
            {/* team.ties: not a Team field, so this cell was always blank */}
            <td />
            <td>
              <FavButton
                objectType="team"
                abbreviation={team.abbreviation}
                starred={team.starred}
                onChange={reload}
              />
            </td>
          </tr>
        </tbody>
      </table>
      <h2>Roster</h2>
      <h3>Players</h3>
      <table key={`players-${version}`}>
        <tbody>
          <tr>
            <th>Player</th>
            <th>Goals</th>
            <th>Assists</th>
            <th>Points</th>
            <th>Shots</th>
          </tr>
          <PlayerRows players={players} onChange={reload} />
        </tbody>
      </table>
      <h3>Goalies</h3>
      <GoalieList goalies={goalies} onChange={reload} />
    </>
  );
}

import type { TeamResponse } from '@api/types';
import TeamTable from '@components/TeamTable';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';
import { useParams } from 'react-router-dom';

import { GoalieTable, PlayerRows } from './PlayerRows';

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
      <TeamTable
        key={`team-${version}`}
        teams={[team]}
        onChange={reload}
        linkNames={false}
      />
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
      <GoalieTable
        key={`goalies-${version}`}
        goalies={goalies}
        onChange={reload}
      />
    </>
  );
}

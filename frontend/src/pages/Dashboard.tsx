import type { DashboardResponse } from '@api/types';
import TeamTable from '@components/TeamTable';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';

import { GoalieTable, PlayerRows } from './PlayerRows';

export default function Dashboard() {
  const { data, reload, version } =
    useApiData<DashboardResponse>('/api/dashboard');
  useSortTable();
  if (!data) return null;

  return (
    <div id="dashboard">
      <h3>Teams</h3>
      <TeamTable
        key={`teams-${version}`}
        teams={data.teams}
        onChange={reload}
      />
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
          <PlayerRows players={data.players} onChange={reload} />
        </tbody>
      </table>
      <h3>Goalies</h3>
      <GoalieTable
        key={`goalies-${version}`}
        goalies={data.goalies}
        onChange={reload}
      />
    </div>
  );
}

import type { TeamsResponse } from '@api/types';
import TeamTable from '@components/TeamTable';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';

export default function Teams() {
  const { data, reload, version } = useApiData<TeamsResponse>('/api/teams');
  useSortTable();
  if (!data) return null;

  return (
    <div id="allTeams">
      <TeamTable key={version} teams={data.teams} onChange={reload} />
    </div>
  );
}

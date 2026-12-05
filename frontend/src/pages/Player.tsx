import type { Player as PlayerData, PlayerResponse } from '@api/types';
import { useSortTable } from '@global/sortTable';
import { useApiData } from '@global/useApiData';
import { useState } from 'react';
import { useParams } from 'react-router-dom';

export default function Player() {
  const { playerId = '' } = useParams();
  const { data, error, version } = useApiData<PlayerResponse>(
    `/api/players/${playerId}`
  );
  // player-modal.js: "All Data" toggles the table (hidden by #all-stats in the CSS).
  const [allStatsDisplay, setAllStatsDisplay] = useState<'block' | 'none'>();
  useSortTable();

  if (error) return <p>{error}</p>;
  if (!data) return null;
  const { player, playerType, allData } = data;

  return (
    <>
      <p>
        {player.firstName} {player.lastName}
      </p>

      <button
        id="myBtn"
        onClick={() =>
          setAllStatsDisplay((d) => (d === 'block' ? 'none' : 'block'))
        }
      >
        All Data
      </button>
      <div id="all-stats" style={{ display: allStatsDisplay }}>
        <table>
          <tbody>
            {allData.map(([key, value]) => (
              <tr key={key}>
                <td style={{ fontWeight: 'bold' }}>{key}</td>
                <td>{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {playerType === 'goalie' ? (
        <p>Catches: {player.shootsCatches}</p>
      ) : (
        <>
          <p>Shoots: {player.shootsCatches}</p>
          <table key={version}>
            <tbody>
              <tr>
                <th>Goals</th>
                <th>Assists</th>
                <th>Shots</th>
                <th />
              </tr>
              <tr>
                <td>{(player as PlayerData).goals}</td>
                <td>{(player as PlayerData).assists}</td>
                <td>{(player as PlayerData).shots}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
    </>
  );
}

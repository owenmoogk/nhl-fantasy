import Navbar from '@components/Navbar';
import { paths } from '@global/paths';
import Account from '@pages/Account';
import ChangePassword from '@pages/ChangePassword';
import Dashboard from '@pages/Dashboard';
import Home from '@pages/Home';
import Login from '@pages/Login';
import Logout from '@pages/Logout';
import NotFound from '@pages/NotFound';
import Player from '@pages/Player';
import Register from '@pages/Register';
import Team from '@pages/Team';
import Teams from '@pages/Teams';
import { Route, Routes, useParams } from 'react-router-dom';

/** /players/<int:playerId>/ only matched numbers. */
function PlayerRoute() {
  const { playerId = '' } = useParams();
  return /^\d+$/.test(playerId) ? <Player key={playerId} /> : <NotFound />;
}

function TeamRoute() {
  const { teamId = '' } = useParams();
  return <Team key={teamId} />;
}

/** The navbar, then the page. */
export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path={paths.home} element={<Home />} />
        <Route path={paths.homeAlias} element={<Home />} />
        <Route path={paths.teams} element={<Teams />} />
        <Route path="/teams/:teamId" element={<TeamRoute />} />
        <Route path="/players/:playerId" element={<PlayerRoute />} />
        <Route path={paths.dashboard} element={<Dashboard />} />
        <Route path={paths.login} element={<Login />} />
        <Route path={paths.logout} element={<Logout />} />
        <Route path={paths.register} element={<Register />} />
        <Route path={paths.account} element={<Account />} />
        <Route path={paths.changePassword} element={<ChangePassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

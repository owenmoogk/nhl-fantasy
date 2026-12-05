import { ADMIN_URL } from '@global/config';
import { paths } from '@global/paths';
import { useSession } from '@global/session';
import { Link } from 'react-router-dom';

export default function Navbar() {
  const { me } = useSession();

  return (
    <div id="topbar">
      <div id="nav">
        <Link to={paths.home}>Home</Link>
        {me.authenticated && (
          <>
            <Link to={paths.teams}>Teams</Link>
            <Link to={paths.dashboard}>Dashboard</Link>
          </>
        )}
        {me.authenticated && me.isSuperuser && <a href={ADMIN_URL}>Admin</a>}
      </div>
      <div className="dropdown" style={{ float: 'right' }}>
        <a className="dropbtn">Account</a>
        <div className="dropdown-content">
          {me.authenticated ? (
            <>
              <Link to={paths.account}>Profile</Link>
              <Link to={paths.logout}>Logout</Link>
            </>
          ) : (
            <Link to={paths.login}>Login</Link>
          )}
        </div>
      </div>
    </div>
  );
}

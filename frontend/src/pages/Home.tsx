import { useSession } from '@global/session';

export default function Home() {
  const { me } = useSession();

  return (
    <>
      <h1>Home Page</h1>
      {me.authenticated ? (
        <h3>Welcome {me.username}</h3>
      ) : (
        <h3>Welcome Guest</h3>
      )}
      <p>NHL Fantasy App</p>
    </>
  );
}

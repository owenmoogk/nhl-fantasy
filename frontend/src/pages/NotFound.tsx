/** What Django answered for a path it didn't know (with DEBUG off). */
export default function NotFound() {
  return (
    <>
      <h1>Not Found</h1>
      <p>The requested resource was not found on this server.</p>
    </>
  );
}

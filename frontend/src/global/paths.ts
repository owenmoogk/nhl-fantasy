/** Routes, relative to the base (/nhl-fantasy/). */
export const paths = {
  home: '/',
  homeAlias: '/home/',
  teams: '/teams',
  team: (abbreviation: string) => `/teams/${abbreviation}`,
  player: (id: number) => `/players/${id}`,
  dashboard: '/dashboard',
  login: '/accounts/login/',
  logout: '/accounts/logout/',
  register: '/register/',
  account: '/account',
  changePassword: '/change-password/',
};

export function loginPath(next: string) {
  return `${paths.login}?next=${encodeURIComponent(next)}`;
}

/**
 * Where to go after logging in: ?next= if it's a path in this app, else home.
 * (Django sent you to /accounts/profile/, a page that never existed.)
 */
export function afterLoginPath(search: string) {
  const next = new URLSearchParams(search).get('next');
  return next?.startsWith('/') && !next.startsWith('//') ? next : paths.home;
}

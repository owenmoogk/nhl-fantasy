/**
 * The JSON the Django views return (backend/<app>/views.py). Decimal fields arrive as
 * strings, e.g. "0.500", so they print exactly as stored.
 */

export type Me =
  | { authenticated: false }
  | {
      authenticated: true;
      id: number;
      username: string;
      isSuperuser: boolean;
    };

/** Every Team / Player / Goalie carries whether the signed-in user starred it. */
interface Starrable {
  starred: boolean;
}

export interface Team extends Starrable {
  [stat: string]: unknown;
  abbreviation: string;
  name: string;
  firstYearOfPlay: number;
  officialSiteUrl: string;
  venue: unknown;
  conference: unknown;
  division: unknown;
  gamesPlayed: number;
  wins: number;
  losses: number;
  ot: number;
  pts: number;
}

interface Person extends Starrable {
  [stat: string]: unknown;
  id: number;
  firstName: string;
  lastName: string;
  shootsCatches: string;
}

export interface Player extends Person {
  goals: number;
  assists: number;
  points: number;
  shots: number;
}

export interface Goalie extends Person {
  games: number;
  wins: number;
  losses: number;
  ot: number;
  saves: number;
  savePercentage: string;
  goalAgainstAverage: string;
  shutouts: number;
}

export interface TeamsResponse {
  teams: Team[];
}

export interface TeamResponse {
  team: Team;
  players: Player[];
  goalies: Goalie[];
}

/** The signed-in user's starred teams, players and goalies. */
export interface DashboardResponse {
  teams: Team[];
  players: Player[];
  goalies: Goalie[];
}

export interface PlayerResponse {
  player: Player | Goalie;
  playerType: 'player' | 'goalie';
  /** [field, value as Python's str() printed it] for the "All Data" table. */
  allData: [string, string][];
}

export interface AccountResponse {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
}

/** A Django form's errors: field name → messages; non-field errors under "__all__". */
export type FormErrors = Record<string, string[] | undefined>;

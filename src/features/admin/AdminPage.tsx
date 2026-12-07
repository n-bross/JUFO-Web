import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { clearStoredRole, getStoredRole, hasAdminAccess, setStoredRole, type UserRole } from '@/lib/admin';

type RegistrationStatus = 'neu' | 'bestätigt' | 'warteliste';
type TournamentFormat = 'single-elimination' | 'group-stage';

type Registration = {
  id: string;
  name: string;
  event: string;
  age: number;
  createdAt: string;
  status: RegistrationStatus;
  preferredTeam: string;
};

type Team = { name: string; players: string[] };

const MOCK_REGISTRATIONS: Registration[] = [
  { id: 'a1', name: 'Lea Sommer', event: 'Volleyball', age: 15, createdAt: '2026-05-01T10:10:00Z', status: 'bestätigt', preferredTeam: 'Blue Hawks' },
  { id: 'a2', name: 'Noah Klein', event: 'Fußball', age: 16, createdAt: '2026-05-03T11:15:00Z', status: 'neu', preferredTeam: 'Red Lions' },
  { id: 'a3', name: 'Mila Bauer', event: 'Volleyball', age: 14, createdAt: '2026-05-02T09:10:00Z', status: 'warteliste', preferredTeam: 'Blue Hawks' },
  { id: 'a4', name: 'Finn Maier', event: 'Basketball', age: 17, createdAt: '2026-05-04T14:00:00Z', status: 'bestätigt', preferredTeam: 'Court Kings' },
  { id: 'a5', name: 'Luca Hoffmann', event: 'Fußball', age: 15, createdAt: '2026-05-05T14:00:00Z', status: 'bestätigt', preferredTeam: 'Red Lions' },
  { id: 'a6', name: 'Emma Richter', event: 'Basketball', age: 16, createdAt: '2026-05-05T08:00:00Z', status: 'neu', preferredTeam: 'Court Kings' },
];

function buildTeams(registrations: Registration[]): Team[] {
  const grouped = registrations.reduce<Record<string, string[]>>((acc, reg) => {
    if (!acc[reg.preferredTeam]) acc[reg.preferredTeam] = [];
    acc[reg.preferredTeam].push(reg.name);
    return acc;
  }, {});

  return Object.entries(grouped).map(([name, players]) => ({ name, players }));
}

const BYE = 'Freilos';

type Match = { id: number; home: string; away: string };
type Round = { title: string; matches: Match[] };

function roundTitle(roundIndex: number, totalRounds: number): string {
  const fromEnd = totalRounds - roundIndex;
  if (fromEnd === 1) return 'Finale';
  if (fromEnd === 2) return 'Halbfinale';
  if (fromEnd === 3) return 'Viertelfinale';
  return `Runde ${roundIndex + 1}`;
}

/** Complete single-elimination bracket; byes go to the first teams so they advance directly. */
function buildSingleElimination(teams: Team[]): Round[] {
  if (teams.length < 2) return [];
  let size = 2;
  while (size < teams.length) size *= 2;

  const slots = [...teams.map((t) => t.name), ...Array<string>(size - teams.length).fill(BYE)];
  const totalRounds = Math.log2(size);
  const rounds: Round[] = [];
  let matchId = 1;

  let entrants = Array.from({ length: size / 2 }, (_, i): [string, string] => [slots[i], slots[size - 1 - i]]);
  for (let r = 0; r < totalRounds; r++) {
    const matches = entrants.map(([home, away]) => ({ id: matchId++, home, away }));
    rounds.push({ title: roundTitle(r, totalRounds), matches });

    const winners = matches.map((m) => (m.away === BYE ? m.home : m.home === BYE ? m.away : `Sieger Spiel ${m.id}`));
    entrants = [];
    for (let i = 0; i < winners.length; i += 2) entrants.push([winners[i], winners[i + 1]]);
  }
  return rounds;
}

type Group = { name: string; teams: Team[]; matches: Array<[string, string]> };

/** Distributes teams over `groupCount` groups and creates a round robin inside each group. */
function buildGroups(teams: Team[], groupCount: number): Group[] {
  const count = Math.max(1, Math.min(groupCount, Math.floor(teams.length / 2) || 1));
  const groups: Group[] = Array.from({ length: count }, (_, i) => ({
    name: `Gruppe ${String.fromCharCode(65 + i)}`,
    teams: [],
    matches: [],
  }));
  teams.forEach((team, i) => groups[i % count].teams.push(team));
  for (const group of groups) {
    group.teams.forEach((a, i) => group.teams.slice(i + 1).forEach((b) => group.matches.push([a.name, b.name])));
  }
  return groups;
}

type SortOrder = 'age-asc' | 'age-desc' | 'time-desc' | 'time-asc';

const sortLabels: Record<SortOrder, string> = {
  'age-asc': 'Alter aufsteigend (dann neueste zuerst)',
  'age-desc': 'Alter absteigend (dann neueste zuerst)',
  'time-desc': 'Anmeldezeitpunkt: neueste zuerst',
  'time-asc': 'Anmeldezeitpunkt: älteste zuerst',
};

const selectClass = 'border rounded px-3 py-2 w-full';

export default function AdminPage() {
  const [role, setRole] = useState<UserRole | null>(() => getStoredRole());
  // DEMO: fixtures only. Real registrations must come from an authenticated API.
  const [registrations] = useState<Registration[]>(MOCK_REGISTRATIONS);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [eventFilter, setEventFilter] = useState('alle');
  const [statusFilter, setStatusFilter] = useState<'alle' | RegistrationStatus>('alle');
  const [teamFilter, setTeamFilter] = useState('alle');
  const [sortOrder, setSortOrder] = useState<SortOrder>('age-asc');

  const [plannerInput, setPlannerInput] = useState<Registration[]>([]);
  const [plannerError, setPlannerError] = useState<string | null>(null);
  const [format, setFormat] = useState<TournamentFormat>('single-elimination');
  const [groupCount, setGroupCount] = useState(2);

  const filtered = useMemo(() => {
    const byTime = (a: Registration, b: Registration) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return registrations
      .filter((r) => (eventFilter === 'alle' ? true : r.event === eventFilter))
      .filter((r) => (statusFilter === 'alle' ? true : r.status === statusFilter))
      .filter((r) => (teamFilter === 'alle' ? true : r.preferredTeam === teamFilter))
      .sort((a, b) => {
        switch (sortOrder) {
          case 'time-asc':
            return byTime(a, b);
          case 'time-desc':
            return byTime(b, a);
          case 'age-asc':
            return a.age - b.age || byTime(b, a);
          case 'age-desc':
            return b.age - a.age || byTime(b, a);
        }
      });
  }, [registrations, eventFilter, statusFilter, teamFilter, sortOrder]);

  /** Filters change which rows are visible, so the selection is reset to avoid acting on hidden rows. */
  const withSelectionReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setSelectedIds([]);
  };

  const selected = filtered.filter((r) => selectedIds.includes(r.id));
  const actionRows = selected.length ? selected : filtered;
  const plannerTeams = useMemo(() => buildTeams(plannerInput), [plannerInput]);

  const handleExport = (type: 'csv' | 'json') => {
    const rows = actionRows;
    if (!rows.length) return;

    const content =
      type === 'json'
        ? JSON.stringify(rows, null, 2)
        : [
            'id,name,event,age,createdAt,status,preferredTeam',
            ...rows.map((r) =>
              [r.id, r.name, r.event, r.age, r.createdAt, r.status, r.preferredTeam]
                .map((v) => `"${String(v).replace(/"/g, '""')}"`)
                .join(',')
            ),
          ].join('\n');

    const blob = new Blob([content], { type: type === 'json' ? 'application/json' : 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `anmeldungen-export.${type}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendToPlanner = () => {
    const eventsInImport = new Set(actionRows.map((r) => r.event));
    if (eventsInImport.size > 1) {
      setPlannerError('Bitte nur Anmeldungen eines Events importieren (zuerst nach Event filtern).');
      return;
    }
    setPlannerError(null);
    setPlannerInput(actionRows);
  };

  const logout = () => {
    clearStoredRole();
    setRole(null);
  };

  if (!hasAdminAccess(role)) {
    return (
      <section className="max-w-2xl mx-auto px-6 py-20 space-y-6">
        <Card className="bg-white text-black border-2 border-black">
          <CardHeader>
            <CardTitle>Admin-Bereich (Demo)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p>
              Dies ist eine <strong>Demo mit Beispieldaten</strong>. Die Rolle wird nur in diesem Browser gespeichert und
              ist <strong>kein Zugriffsschutz</strong>. Echte Anmeldungen werden hier nicht angezeigt.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button size="sm" onClick={() => { setStoredRole('admin'); setRole('admin'); }}>Demo als Admin öffnen</Button>
              <Button size="sm" variant="secondary" onClick={() => { setStoredRole('editor'); setRole('editor'); }}>Als Editor testen</Button>
              <Button size="sm" variant="ghost" onClick={logout}>Abmelden</Button>
            </div>
          </CardContent>
        </Card>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-12 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold">Admin Dashboard</h1>
        <Button variant="ghost" size="sm" onClick={logout}>Logout</Button>
      </div>
      <p className="rounded-lg border-2 border-orange-400 bg-orange-50 px-4 py-3 text-sm text-orange-900">
        Demo-Modus: Alle Daten auf dieser Seite sind Beispieldaten, keine echten Anmeldungen.
      </p>

      <Card className="bg-white text-black border-2 border-black">
        <CardHeader><CardTitle>Tool 1: Anmeldungsübersicht</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-4 gap-3">
            <label className="text-sm font-semibold space-y-1">
              <span>Event</span>
              <select className={selectClass} value={eventFilter} onChange={(e) => withSelectionReset(setEventFilter)(e.target.value)}>
                {['alle', ...new Set(registrations.map((r) => r.event))].map((e) => <option key={e}>{e}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold space-y-1">
              <span>Status</span>
              <select className={selectClass} value={statusFilter} onChange={(e) => withSelectionReset(setStatusFilter)(e.target.value as 'alle' | RegistrationStatus)}>
                {['alle', 'neu', 'bestätigt', 'warteliste'].map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold space-y-1">
              <span>Teamwunsch</span>
              <select className={selectClass} value={teamFilter} onChange={(e) => withSelectionReset(setTeamFilter)(e.target.value)}>
                {['alle', ...new Set(registrations.map((r) => r.preferredTeam))].map((team) => <option key={team}>{team}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold space-y-1">
              <span>Sortierung</span>
              <select className={selectClass} value={sortOrder} onChange={(e) => setSortOrder(e.target.value as SortOrder)}>
                {(Object.keys(sortLabels) as SortOrder[]).map((key) => <option key={key} value={key}>{sortLabels[key]}</option>)}
              </select>
            </label>
          </div>

          <div className="overflow-auto border rounded-lg">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50"><tr>{['', 'Name', 'Event', 'Alter', 'Zeitpunkt', 'Status', 'Teamwunsch'].map((h) => <th className="text-left p-2" key={h}>{h}</th>)}</tr></thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="p-2"><input type="checkbox" aria-label={`${r.name} (${r.event}) auswählen`} checked={selectedIds.includes(r.id)} onChange={() => setSelectedIds((prev) => prev.includes(r.id) ? prev.filter((id) => id !== r.id) : [...prev, r.id])} /></td>
                    <td className="p-2">{r.name}</td><td className="p-2">{r.event}</td><td className="p-2">{r.age}</td><td className="p-2">{new Date(r.createdAt).toLocaleString('de-DE')}</td><td className="p-2">{r.status}</td><td className="p-2">{r.preferredTeam}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-sm text-black/70">
            Export und Import verwenden {selected.length ? `${selected.length} ausgewählte` : `alle ${filtered.length} sichtbaren`} Anmeldungen.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => handleExport('csv')}>Tool 2: Export CSV</Button>
            <Button size="sm" variant="secondary" onClick={() => handleExport('json')}>Tool 2: Export JSON</Button>
            <Button size="sm" variant="accent" onClick={sendToPlanner}>In Turnierplaner importieren</Button>
          </div>
          {plannerError && <p role="alert" className="text-sm font-medium text-red-700">{plannerError}</p>}
        </CardContent>
      </Card>

      <Card className="bg-white text-black border-2 border-black">
        <CardHeader><CardTitle>Tool 3: Turnierplaner</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4 items-end">
            <label className="text-sm font-semibold space-y-1">
              <span>Turnierformat</span>
              <select className={selectClass} value={format} onChange={(e) => setFormat(e.target.value as TournamentFormat)}>
                <option value="single-elimination">K.-o.-System (Single-Elimination)</option>
                <option value="group-stage">Gruppenphase</option>
              </select>
            </label>
            {format === 'group-stage' && (
              <label className="text-sm font-semibold space-y-1">
                <span>Anzahl Gruppen</span>
                <select className={selectClass} value={groupCount} onChange={(e) => setGroupCount(Number(e.target.value))}>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
            )}
            <p>{plannerInput.length} importierte Anmeldungen · {plannerTeams.length} Teams erzeugt</p>
          </div>

          {plannerTeams.length > 0 && plannerTeams.length < 2 && <p className="text-sm text-black/70">Für einen Spielplan werden mindestens zwei Teams benötigt.</p>}

          {format === 'group-stage' && plannerTeams.length >= 2 && (
            <div className="grid md:grid-cols-2 gap-3">
              {buildGroups(plannerTeams, groupCount).map((group) => (
                <div key={group.name} className="border rounded p-3 space-y-2">
                  <p className="font-bold">{group.name}</p>
                  <ul className="text-sm text-gray-700">
                    {group.teams.map((team) => <li key={team.name}><strong>{team.name}</strong>: {team.players.join(', ')}</li>)}
                  </ul>
                  <ul className="text-sm space-y-1">
                    {group.matches.map(([home, away]) => <li key={`${home}-${away}`}>{home} vs. {away}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {format === 'single-elimination' && plannerTeams.length >= 2 && (
            <div className="space-y-4">
              {buildSingleElimination(plannerTeams).map((round) => (
                <div key={round.title} className="space-y-2">
                  <p className="font-bold">{round.title}</p>
                  {round.matches.map((match) => (
                    <div key={match.id} className="border rounded p-3 flex justify-between gap-2">
                      <span className="text-xs text-black/50">Spiel {match.id}</span>
                      <span>{match.home}</span>
                      <span>vs.</span>
                      <span>{match.away}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

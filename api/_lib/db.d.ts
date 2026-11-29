// Minimal typing for the subset of node-postgres the API uses.
export interface QueryResult<R = Record<string, unknown>> {
  rows: R[];
  rowCount: number | null;
}

export interface Queryable {
  query<R = Record<string, unknown>>(text: string, values?: unknown[]): Promise<QueryResult<R>>;
}

export interface PoolClient extends Queryable {
  release(): void;
}

export interface DbPool extends Queryable {
  connect(): Promise<PoolClient>;
}

export function normalizeConnectionString(connectionString: string, isProduction: boolean): string;
export function getPool(): DbPool;

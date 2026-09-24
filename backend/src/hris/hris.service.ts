import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ConnectionPool, ISqlType } from 'mssql';

export interface TypedSqlParam {
  type: ISqlType | (() => ISqlType);
  value: unknown;
}

function isTypedParam(value: unknown): value is TypedSqlParam {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    'value' in value
  );
}

export const HRIS_FACTORIES = [
  'JAZ',
  'JZS',
  'LHG',
  'LYG',
  'LVL',
  'LYM',
  'LYV',
] as const;

export type HrisFactory = (typeof HRIS_FACTORIES)[number];

// LYG is the real-world factory code whose accounts live in the LIY_ERP
// database (confirmed against the actual frontend's factory list — the
// "LIY" key used here previously was a wrong guess based on the DB name).
const FACTORY_DATABASE: Record<HrisFactory, string> = {
  JAZ: 'JAZ_HRIS',
  JZS: 'JZS_HRIS',
  LHG: 'LHG_HRIS',
  LYG: 'LIY_ERP',
  LVL: 'LVL_HRIS',
  LYM: 'LYM_HRIS',
  LYV: 'LYV_HRIS',
};

@Injectable()
export class HrisService implements OnModuleDestroy {
  private pools = new Map<string, ConnectionPool>();

  constructor(private readonly configService: ConfigService) {}

  private async getPool(factory: HrisFactory) {
    const database = FACTORY_DATABASE[factory];
    if (!database) {
      throw new Error(`Unknown HRIS factory: ${factory}`);
    }

    let pool = this.pools.get(database);
    if (!pool) {
      pool = new ConnectionPool({
        server: this.configService.getOrThrow<string>('HRIS_DB_HOST'),
        port: Number(this.configService.get('HRIS_DB_PORT', 1433)),
        database,
        user: this.configService.getOrThrow<string>('HRIS_DB_USER'),
        password: this.configService.getOrThrow<string>('HRIS_DB_PASSWORD'),
        options: {
          trustServerCertificate: true,
          encrypt: false,
        },
      });
      this.pools.set(database, pool);
    }

    if (!pool.connected && !pool.connecting) {
      await pool.connect();
    }
    return pool;
  }

  /**
   * Params may be a plain value (type auto-inferred by the driver — a JS
   * string becomes NVarChar/Unicode) or a `{ type, value }` pair to bind an
   * explicit SQL type. This matters for anything compared against a legacy
   * hash (e.g. HASHBYTES): the legacy system always bound strings as
   * `sql.VarChar`, and NVarChar vs VarChar produce different hash bytes for
   * the same text.
   */
  async query<T = unknown>(
    factory: HrisFactory,
    sqlText: string,
    params: Record<string, unknown | TypedSqlParam> = {},
  ) {
    const pool = await this.getPool(factory);
    const request = pool.request();
    for (const [key, value] of Object.entries(params)) {
      if (isTypedParam(value)) {
        request.input(key, value.type, value.value);
      } else {
        request.input(key, value);
      }
    }
    const result = await request.query<T>(sqlText);
    return result.recordset;
  }

  async onModuleDestroy() {
    await Promise.all(
      [...this.pools.values()].map((pool) =>
        pool.connected ? pool.close() : Promise.resolve(),
      ),
    );
  }
}

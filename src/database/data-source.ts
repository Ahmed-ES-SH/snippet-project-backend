import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { getDatabaseSslOptions } from '../../config/database-ssl.helper';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',

  url: process.env.DATABASE_URL as string,

  entities: ['src/**/*.entity.ts'],

  migrations: ['src/database/migrations/*.ts'],

  synchronize: false,

  ssl: getDatabaseSslOptions(process.env.NODE_ENV, process.env.DB_CA_CERT),
} as DataSourceOptions);

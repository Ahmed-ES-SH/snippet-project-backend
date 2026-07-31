import { DataSource, DataSourceOptions } from 'typeorm';
import * as dotenv from 'dotenv';
import { getDatabaseSslOptions } from '../../config/database-ssl.helper';

dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL as string,
  entities: [isProd ? 'dist/**/*.entity.js' : 'src/**/*.entity.ts'],
  migrations: [
    isProd ? 'dist/database/migrations/*.js' : 'src/database/migrations/*.ts',
  ],
  synchronize: false,
  ssl: getDatabaseSslOptions(process.env.NODE_ENV, process.env.DB_CA_CERT),
});

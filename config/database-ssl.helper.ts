////////////////////////////////////////////////////////
////////////////// Database SSL Helper //////////////////
////////////////////////////////////////////////////////

/**
 * Returns SSL options for the PostgreSQL connection.
 *
 * In production: verifies the server certificate using the provided CA cert.
 * If DB_CA_CERT is not set, falls back to the system CA store.
 *
 * In non-production: accepts self-signed certificates (rejectUnauthorized: false).
 */
export function getDatabaseSslOptions(
  nodeEnv: string | undefined,
  dbCaCert?: string,
) {
  if (nodeEnv === 'production') {
    return {
      rejectUnauthorized: true,
      ...(dbCaCert ? { ca: dbCaCert } : {}),
    };
  }

  return { rejectUnauthorized: false };
}

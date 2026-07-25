import * as Joi from 'joi';

////////////////////////////////////////////////////////
////////////////// Env Validation Schema ///////////////
////////////////////////////////////////////////////////

export const envValidationSchema = Joi.object({
  // App
  NODE_ENV: Joi.string()
    .valid('development', 'production', 'test')
    .default('development'),
  PORT: Joi.number().default(5000),
  FRONTEND_URL: Joi.string().uri().required(),

  // Database
  DATABASE_URL: Joi.string().required(),
  DB_CA_CERT: Joi.string().optional(),

  // JWT Access
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_EXPIRES_IN: Joi.string().required(),

  // JWT Refresh
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  REFRESH_TOKEN_EXPIRES_IN: Joi.string().required(),

  // JWT Email Verification
  JWT_EMAIL_VERIFICATION_SECRET: Joi.string().min(32).required(),
  JWT_EMAIL_VERIFICATION_EXPIRES_IN: Joi.string().required(),

  // JWT Password Reset
  JWT_PASSWORD_RESET_SECRET: Joi.string().min(32).required(),
  JWT_PASSWORD_RESET_EXPIRES_IN: Joi.string().required(),

  // Mail
  MAIL_HOST: Joi.string().required(),
  MAIL_PORT: Joi.number().required(),
  MAIL_USER: Joi.string().required(),
  MAIL_PASS: Joi.string().required(),
  MAIL_FROM: Joi.string().required(),

  // OAuth Google (conditional: all or none)
  GOOGLE_CLIENT_ID: Joi.string().optional(),
  GOOGLE_CLIENT_SECRET: Joi.when('GOOGLE_CLIENT_ID', {
    is: Joi.exist(),
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  GOOGLE_CALLBACK_URL: Joi.when('GOOGLE_CLIENT_ID', {
    is: Joi.exist(),
    then: Joi.string().uri().required(),
    otherwise: Joi.optional(),
  }),

  // OAuth GitHub (conditional: all or none)
  GITHUB_CLIENT_ID: Joi.string().optional(),
  GITHUB_CLIENT_SECRET: Joi.when('GITHUB_CLIENT_ID', {
    is: Joi.exist(),
    then: Joi.required(),
    otherwise: Joi.optional(),
  }),
  GITHUB_CALLBACK_URL: Joi.when('GITHUB_CLIENT_ID', {
    is: Joi.exist(),
    then: Joi.string().uri().required(),
    otherwise: Joi.optional(),
  }),
});

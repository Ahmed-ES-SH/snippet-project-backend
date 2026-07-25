import { ConfigModuleOptions } from '@nestjs/config';
import { envValidationSchema } from './envValidation.config';

////////////////////////////////////////////////////////
////////////////// Config Module Options ///////////////
////////////////////////////////////////////////////////

export const CONFIG_OPTIONS: ConfigModuleOptions = {
  isGlobal: true,
  envFilePath: ['.env', '.env.local'],
  validationSchema: envValidationSchema,
  validationOptions: {
    abortEarly: true,
  },
};

import { createApp } from './app';
import dotenv from 'dotenv';
import { requireEnv } from './shared/utils/env';
import { validateEnvironment } from './shared/config/validation';

dotenv.config();

// Validate all required environment variables
validateEnvironment();

const port = Number(requireEnv('PORT'));
const app = createApp();

app.listen(port, () => {
  console.log(`Express user service running on http://localhost:${port}`);
});

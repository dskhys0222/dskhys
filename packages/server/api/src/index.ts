import { app } from './app.js';
import { migrateAuthSchema } from './auth/auth.js';

const PORT = process.env.PORT || 3000;

console.log('[API] NODE_ENV:', process.env.NODE_ENV);
console.log('[API] PORT:', PORT);
console.log('[API] ALLOWED_DOMAIN:', process.env.ALLOWED_DOMAIN || 'not set');

await migrateAuthSchema();

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

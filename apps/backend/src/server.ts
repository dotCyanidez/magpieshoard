import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3001);
const app = createApp();

app.listen(port, () => {
  console.log(`[magpies-hoard-backend] Listening on http://localhost:${port}`);
  console.log(`[magpies-hoard-backend] Swagger UI at http://localhost:${port}/api/docs`);
});

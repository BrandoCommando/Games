import { createApp } from './api/app.js';

const app = createApp();
const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`Board game backend listening on :${port}`);
});

import express from 'express';
import { fileURLToPath } from 'node:url';

const app = express();
app.use(express.static(fileURLToPath(new URL('./dist', import.meta.url))));
app.listen(Number(process.env.PORT || 4173), '127.0.0.1', function () {
  console.log('Checkout Lab: http://127.0.0.1:' + this.address().port);
});

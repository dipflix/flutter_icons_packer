'use strict';

const { createApp } = require('./src/app');

const PORT = process.env.PORT || 3177;
const app = createApp();

app.listen(PORT, () => {
  console.log(`Flutter Icon Packer: http://localhost:${PORT}`);
});

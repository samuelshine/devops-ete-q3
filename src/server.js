const { createApp } = require('./app');
const { createStore } = require('./store');

const store = createStore();
const port = Number(process.env.PORT || 3000);
const server = createApp(store).listen(port, () => console.log(`name-my-pet listening on ${port} (storage: ${store.kind})`));
const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

const io = require('socket.io-client');

const socket = io('http://localhost:5000', {
  reconnectionDelayMax: 10000,
});

socket.on('connect', () => {
  console.log('Successfully connected to Socket.IO Server! ID:', socket.id);
  socket.disconnect();
  process.exit(0);
});

socket.on('connect_error', (err) => {
  console.error('Connection error:', err.message);
  process.exit(1);
});

console.log('Attempting to connect to http://localhost:5000...');
setTimeout(() => {
  console.error('Connection timed out after 5 seconds.');
  process.exit(1);
}, 5000);

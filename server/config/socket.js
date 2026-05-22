let ioInstance = null;

module.exports = {
  init: (server) => {
    const { Server } = require('socket.io');
    ioInstance = new Server(server, {
      cors: {
        origin: '*', // In production, replace with client URL
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
      },
    });

    ioInstance.on('connection', (socket) => {
      console.log(`Socket Connected: ${socket.id}`);

      // User joins a room depending on their profile
      socket.on('join', (data) => {
        if (!data || !data.userId || !data.role) return;

        console.log(`User ${data.userId} with role ${data.role} joined socket room`);

        // All admins join the 'admins' room
        if (data.role === 'admin') {
          socket.join('admins');
          console.log(`Socket joined room: admins`);
        }

        // Each agent/user joins their personal room
        socket.join(`user_${data.userId}`);
        console.log(`Socket joined room: user_${data.userId}`);
      });

      socket.on('disconnect', () => {
        console.log(`Socket Disconnected: ${socket.id}`);
      });
    });

    return ioInstance;
  },

  getIO: () => {
    if (!ioInstance) {
      // Return a fallback logger if socket is not initialized (e.g. in tests or seeds)
      return {
        to: () => ({
          emit: (event, data) => {
            console.log(`[Socket Mock Emit - Not Initialized] Event: ${event}`, data);
          }
        }),
        emit: (event, data) => {
          console.log(`[Socket Mock Emit - Not Initialized] Event: ${event}`, data);
        }
      };
    }
    return ioInstance;
  },
};

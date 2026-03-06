import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import os from 'os';

function getLocalIp() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                return iface.address;
            }
        }
    }
    return '127.0.0.1';
}

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // allow all for local dev
        methods: ["GET", "POST"]
    }
});

// Store state per room instead of globally
const rooms = {}; // { roomId: { masterGameState: object, hostId: string } }

io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    socket.emit('serverIp', getLocalIp());

    // Join a specific room
    socket.on('joinRoom', ({ roomId, isHost }) => {
        socket.join(roomId);
        console.log(`Client ${socket.id} joined room ${roomId} (Host: ${isHost})`);

        if (!rooms[roomId]) {
            rooms[roomId] = { masterGameState: null, hostId: null };
        }

        if (isHost) {
            rooms[roomId].hostId = socket.id;
        }

        // Send current state to newly joined client
        if (rooms[roomId].masterGameState) {
            socket.emit('stateUpdated', rooms[roomId].masterGameState);
        }
    });

    // When a host (master client) or any client sends the latest full state, save and broadcast it
    socket.on('syncState', ({ roomId, state }) => {
        console.log(`[Server] syncState received for room ${roomId}, isGameStarted: ${state?.isGameStarted}`);
        if (roomId && rooms[roomId]) {
            rooms[roomId].masterGameState = state;
            console.log(`[Server] Broadcasting stateUpdated to room ${roomId}`);
            socket.to(roomId).emit('stateUpdated', rooms[roomId].masterGameState);
        } else {
            console.log(`[Server] ⚠️ syncState rejected: room ${roomId} does not exist`);
        }
    });

    // Relay generic actions from players to the host/other clients
    socket.on('playerAction', ({ roomId, actionData }) => {
        if (roomId) {
            // broadcast to room, host will process
            socket.to(roomId).emit('playerAction', actionData);
        }
    });

    // Host ends the game - broadcast to all in room
    socket.on('endGame', ({ roomId }) => {
        if (roomId && rooms[roomId]) {
            console.log(`[Server] Game ended in room ${roomId}`);
            io.to(roomId).emit('gameEnded');
            delete rooms[roomId]; // clean up room state
        }
    });

    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
        // Clean up rooms if needed (optional for now, might be complex if host drops temporarily)
    });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Socket.IO Server running on port ${PORT} (0.0.0.0)`);
});

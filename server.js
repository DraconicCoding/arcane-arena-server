const { WebSocketServer } = require('ws');
const http = require('http');

// Create a basic HTTP server (needed for platforms like Glitch/Render)
const server = http.createServer();
const wss = new WebSocketServer({ server });

// Keep track of connected players
const clients = new Map();

wss.on('connection', (ws) => {
    // Generate a random ID for the new player
    const playerId = Math.random().toString(36).substring(2, 9);
    clients.set(ws, playerId);

    console.log(`Player ${playerId} joined.`);

    // Tell the new player their ID
    ws.send(JSON.stringify({ type: 'init', id: playerId }));

    // Listen for messages from this player
    ws.on('message', (message) => {
        const data = JSON.parse(message);
        
        // Broadcast this message to EVERYONE ELSE
        for (const [client, id] of clients.entries()) {
            if (client !== ws && client.readyState === 1) { // 1 means OPEN
                // Attach the sender's ID so others know who moved/shot
                data.senderId = playerId;
                client.send(JSON.stringify(data));
            }
        }
    });

    // Handle a player disconnecting
    ws.on('close', () => {
        console.log(`Player ${playerId} left.`);
        clients.delete(ws);
        
        // Tell everyone else to remove this player
        for (const client of clients.keys()) {
            if (client.readyState === 1) {
                client.send(JSON.stringify({ type: 'player_left', id: playerId }));
            }
        }
    });
});

// Start listening for connections
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`WebSocket server running on port ${PORT}`);
});

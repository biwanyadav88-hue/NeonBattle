const WebSocket = require("ws");

const wss = new WebSocket.Server({
    port: 8080
});

let players = {};

wss.on("connection", (ws) => {
    const id = Math.random().toString(36).slice(2, 10);

    players[id] = {
        x: 200,
        y: 200,
        health: 100
    };

    console.log("Player connected:", id);

    ws.send(JSON.stringify({
        type: "welcome",
        id: id
    }));

    ws.on("message", (message) => {
        try {
            const data = JSON.parse(message.toString());

            if (data.type === "move") {
                const player = players[id];

                if (!player) return;

                player.x = Math.max(0, Math.min(1000, player.x + Math.max(-10, Math.min(10, Number(data.dx) || 0))));
                player.y = Math.max(0, Math.min(1000, player.y + Math.max(-10, Math.min(10, Number(data.dy) || 0))));
            }
        } catch (error) {
            console.log("Invalid message");
        }
    });

    ws.on("close", () => {
        delete players[id];
        console.log("Player disconnected:", id);
    });
});

setInterval(() => {
    const state = JSON.stringify({
        type: "state",
        players
    });

    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(state);
        }
    });
}, 50);

console.log("NEON BATTLE SERVER RUNNING ON PORT 8080");


const bonjour = require('bonjour')();
const os = require('os');
const WebSocket = require('ws');

// Identity
const HOSTNAME = os.hostname();
const SERVICE_TYPE = 'vibe-engine';
const PORT = 18789; // OpenClaw gateway port or custom p2p port

// State
const peers = new Map();

// 1. Broadcast Presence
function startBroadcasting() {
    console.log(`[P2P] Broadcasting service: ${SERVICE_TYPE} on port ${PORT}`);
    bonjour.publish({ name: `vibe-agent-${HOSTNAME}`, type: SERVICE_TYPE, port: PORT });
}

// 2. Discover Peers
function startDiscovery(onPeerFound) {
    console.log('[P2P] Scanning for Vibe Agents...');
    bonjour.find({ type: SERVICE_TYPE }, (service) => {
        if (service.name !== `vibe-agent-${HOSTNAME}` && !peers.has(service.name)) {
            console.log('[P2P] Found Peer:', service.name, service.addresses);
            peers.set(service.name, service);
            connectToPeer(service, onPeerFound);
        }
    });
}

// 3. Connect via WebSocket
function connectToPeer(service, onPeerFound) {
    const ip = service.addresses[0]; // Take first IP
    const wsUrl = `ws://${ip}:${service.port}`;
    
    console.log(`[P2P] Connecting to ${service.name} at ${wsUrl}...`);
    const ws = new WebSocket(wsUrl);

    ws.on('open', () => {
        console.log(`[P2P] Connected to ${service.name}!`);
        // Send Handshake
        ws.send(JSON.stringify({ type: 'HANDSHAKE', from: HOSTNAME, vibe: 'IMMACULATE' }));
        if (onPeerFound) onPeerFound(service.name);
    });

    ws.on('message', (data) => {
        const msg = JSON.parse(data);
        console.log(`[P2P] Message from ${service.name}:`, msg);
        // Handle Vibe Sync logic here
    });

    ws.on('error', (err) => console.error(`[P2P] Error with ${service.name}:`, err.message));
}

module.exports = { startBroadcasting, startDiscovery };

const WebSocket = require('ws');

const ws1 = new WebSocket('wss://dencewance-go.onrender.com/ws/chat');
const ws2 = new WebSocket('wss://dencewance-go.onrender.com/ws/chat');

let callerId = 'user-A';
let receiverId = 'user-B';

ws1.on('open', () => {
  ws1.send(JSON.stringify({ type: 'identify', sender_id: callerId }));
  setTimeout(() => {
    console.log("WS1 sending call_offer to", receiverId);
    ws1.send(JSON.stringify({
      type: 'call_offer',
      sender_id: callerId,
      target_id: receiverId,
      data: { type: 'offer', sdp: 'dummy' }
    }));
  }, 1000);
});

ws2.on('open', () => {
  ws2.send(JSON.stringify({ type: 'identify', sender_id: receiverId }));
});

ws2.on('message', (msg) => {
  console.log("WS2 received:", msg.toString());
});

setTimeout(() => process.exit(0), 15000);

// Worker: app nu Metered TURN servers di list bhejda hai
const ICE = [
  { urls: "stun:stun.relay.metered.ca:80" },
  { urls: "turn:global.relay.metered.ca:80", username: "4a44e9a19da27c68755c22ff", credential: "+5EIgrgFVPSaLwJO" },
  { urls: "turn:global.relay.metered.ca:80?transport=tcp", username: "4a44e9a19da27c68755c22ff", credential: "+5EIgrgFVPSaLwJO" },
  { urls: "turn:global.relay.metered.ca:443", username: "4a44e9a19da27c68755c22ff", credential: "+5EIgrgFVPSaLwJO" },
  { urls: "turns:global.relay.metered.ca:443?transport=tcp", username: "4a44e9a19da27c68755c22ff", credential: "+5EIgrgFVPSaLwJO" }
];

export default {
  async fetch(req) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': '*'
    };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    return new Response(JSON.stringify(ICE), {
      headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
    });
  }
};

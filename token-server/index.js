const express = require('express');
const cors = require('cors');
const { AccessToken } = require('livekit-server-sdk');

const app = express();
app.use(cors());
app.use(express.json());

app.post('/call-token', async (req, res) => {
  const { roomName, participantName } = req.body || {};
  if (!roomName || !participantName) {
    return res.status(400).json({ error: 'Missing roomName or participantName' });
  }

  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  const wsUrl = process.env.LIVEKIT_URL;

  if (!apiKey || !apiSecret || !wsUrl) {
    return res.status(500).json({ error: 'LiveKit env vars not configured' });
  }

  const at = new AccessToken(apiKey, apiSecret, {
    identity: String(participantName),
    ttl: '2h',
  });
  at.addGrant({
    roomJoin: true,
    room: String(roomName),
    canPublish: true,
    canSubscribe: true,
  });

  const token = await at.toJwt();
  res.json({ token, wsUrl });
});

app.get('/', (_req, res) => res.send('Meridian Call Token Server is running'));

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`Listening on port ${port}`));

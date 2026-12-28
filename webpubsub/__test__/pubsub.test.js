const { expect } = require('chai');
const WebSocket = require('ws');
const axios = require('axios');

const server = 'pubsub:8080';

describe('WebSocket Pub/Sub integration test', function () {
  const wsUrl = `ws://${server}/subscribe?channels=chan1,chan2`;  // Change si besoin
  const postUrl = `http://${server}/publish`;
  const testPayload = { message: 'Hello WebSocket', "channel": "chan1" };

  let ws;
  let receivedMessage;

  beforeEach(function (done) {
    ws = new WebSocket(wsUrl, {
      headers: {
        'Authorization': 'Bearer qwerty'
      }
    });

    ws.on('open', () => {
      console.log('WebSocket connected');
    });

    ws.on('message', (data) => {
      receivedMessage = JSON.parse(data);
    });

    ws.on('error', (err) => {
      done(err); // Fait échouer le test si erreur de connexion
    });
      done();  // Signal que le test peut continuer une fois le message reçu
  });

  afterEach(function () {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.close();
    }
  });

  it('should receive the same JSON over WebSocket after POST', async function () {
    // Lance la requête POST pendant que WebSocket écoute
    await axios.post(postUrl, testPayload, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer qwerty'
      }
    });

    // Attend que le WebSocket ait reçu le message
    await new Promise((resolve) => setTimeout(resolve, 300)); // Donne un petit délai

    expect(receivedMessage).to.deep.equal(testPayload);
  });
});

const openServer = 'pubsub-open:8080';

const post = (host, body, headers = {}) =>
  axios.post(`http://${host}/publish`, body, {
    headers,
    transformRequest: [(d) => d],
    validateStatus: () => true,
  });

const subscribe = (host, options = {}) =>
  new Promise((resolve) => {
    const ws = new WebSocket(`ws://${host}/subscribe?channels=chan1`, options);
    ws.on('open', () => resolve({ ws, status: 101 }));
    ws.on('unexpected-response', (req, res) => {
      req.destroy();
      resolve({ ws, status: res.statusCode });
    });
    ws.on('error', () => resolve({ ws, status: 0 }));
  });

describe('Malformed messages', function () {
  const auth = { Authorization: 'Bearer qwerty' };

  ['[]', '1', '"x"', 'null', '{', '{"a":1}', '{"channel":{}}'].forEach((body) => {
    it(`should refuse ${body} and stay alive`, async function () {
      expect((await post(server, body, auth)).status).to.equal(400);
      expect((await post(server, '{"channel":"chan1"}', auth)).status).to.equal(200);
    });
  });
});

describe('Server without token', function () {
  const message = '{"channel":"chan1"}';

  it('should accept requests without Origin', async function () {
    expect((await post(openServer, message)).status).to.equal(200);
  });

  it('should refuse a publication from another site', async function () {
    for (const Origin of ['http://evil.example.com', 'null']) {
      expect((await post(openServer, message, { Origin })).status).to.equal(403);
    }
  });

  it('should refuse a subscription from another site', async function () {
    const { status } = await subscribe(openServer, { origin: 'http://evil.example.com' });
    expect(status).to.equal(403);
  });

  it('should accept the Origin set by LLNG clients', async function () {
    const { ws, status } = await subscribe(openServer, { origin: `http://${openServer}` });
    expect(status).to.equal(101);
    ws.terminate();
  });

  it('should limit the number of connections, then recover', async function () {
    await new Promise((resolve) => setTimeout(resolve, 300));
    const clients = [];
    for (let i = 0; i < 6; i++) clients.push(await subscribe(openServer));
    expect(clients.map((c) => c.status)).to.deep.equal([101, 101, 101, 101, 101, 0]);
    clients.forEach((c) => c.ws.terminate());
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect((await post(openServer, message)).status).to.equal(200);
  });
});

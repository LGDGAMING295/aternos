const mineflayer = require('mineflayer');

const HOST = 'FakeTokenOP.aternos.me';
const PORT = 48586;
const BOT_USERNAME = '24_7_AFK';
const PASSWORD = 'khuzaimabot';
const RECONNECT_DELAY = 3500;

let bot;
let reconnectTimer;
let isLoggedIn = false;

function createBot() {
  console.log(`[BOT] Connecting to ${HOST}:${PORT}...`);
  isLoggedIn = false;

  bot = mineflayer.createBot({
    host: HOST,
    port: PORT,
    username: BOT_USERNAME,
    version: '1.20.1',
    hideErrors: false,
    auth: 'offline',
  });

  bot.on('login', () => {
    console.log(`[BOT] Successfully logged in as ${bot.username}`);
    console.log(`[BOT] Server: ${HOST}:${PORT}`);
    startAntiAFK();

    setTimeout(() => {
      if (!isLoggedIn) {
        console.log('[AUTH] Sending /login as fallback...');
        bot.chat(`/login ${PASSWORD}`);
        setTimeout(() => {
          if (!isLoggedIn) {
            console.log('[AUTH] Sending /register as fallback...');
            bot.chat(`/register ${PASSWORD} ${PASSWORD}`);
          }
        }, 2000);
      }
    }, 4000);
  });

  bot.on('spawn', () => {
    console.log('[BOT] Bot spawned in the world!');
  });

  bot.on('message', (jsonMsg) => {
    const msg = jsonMsg.toString().toLowerCase();
    console.log(`[MSG] ${jsonMsg.toString()}`);

    if (
      msg.includes('please login') ||
      msg.includes('please log in') ||
      msg.includes('you need to login') ||
      msg.includes('login to play') ||
      msg.includes('use /login') ||
      msg.includes('log in to continue') ||
      (msg.includes('/login') && !msg.includes('not registered or already'))
    ) {
      if (isLoggedIn) return;
      console.log('[AUTH] Login prompt detected! Sending /login...');
      setTimeout(() => {
        bot.chat(`/login ${PASSWORD}`);
        isLoggedIn = true;
      }, 1000);
    }

    if (
      msg.includes('please register') ||
      msg.includes('you need to register') ||
      msg.includes('use /register') ||
      msg.includes('register to play') ||
      (msg.includes('/register') && !msg.includes('not registered or already'))
    ) {
      if (isLoggedIn) return;
      console.log('[AUTH] Register prompt detected! Sending /register...');
      setTimeout(() => {
        bot.chat(`/register ${PASSWORD} ${PASSWORD}`);
        setTimeout(() => {
          bot.chat(`/login ${PASSWORD}`);
          isLoggedIn = true;
        }, 2000);
      }, 1000);
    }

    if (
      msg.includes('successfully logged in') ||
      msg.includes('you are now logged in') ||
      msg.includes('logged in successfully') ||
      msg.includes('welcome back') ||
      msg.includes('successfully registered')
    ) {
      isLoggedIn = true;
      console.log('[AUTH] Login/Register successful!');
    }
  });

  bot.on('chat', (username, message) => {
    if (username === bot.username) return;
    console.log(`[CHAT] <${username}> ${message}`);

    if (message.toLowerCase() === '!status') {
      bot.chat('AFK Bot is online and running!');
    }
    if (message.toLowerCase() === '!pos' && bot.entity) {
      const pos = bot.entity.position;
      bot.chat(`My position: X:${Math.floor(pos.x)} Y:${Math.floor(pos.y)} Z:${Math.floor(pos.z)}`);
    }
  });

  bot.on('kicked', (reason) => {
    console.log(`[BOT] Kicked from server: ${reason}`);
    scheduleReconnect();
  });

  bot.on('error', (err) => {
    console.log(`[BOT] Error: ${err.message}`);
    scheduleReconnect();
  });

  bot.on('end', () => {
    console.log('[BOT] Disconnected from server.');
    scheduleReconnect();
  });

  bot.on('health', () => {
    if (bot.health < 5) {
      console.log('[BOT] Health low! Eating food if available...');
      bot.consume().catch(() => {});
    }
  });
}

let afkInterval;

function startAntiAFK() {
  if (afkInterval) clearInterval(afkInterval);

  afkInterval = setInterval(() => {
    if (!bot || !bot.entity) return;

    const actions = ['jump', 'sneak', 'look'];
    const action = actions[Math.floor(Math.random() * actions.length)];

    try {
      if (action === 'jump') {
        bot.setControlState('jump', true);
        setTimeout(() => bot.setControlState('jump', false), 500);
        console.log('[AFK] Jumped to stay active');
      } else if (action === 'sneak') {
        bot.setControlState('sneak', true);
        setTimeout(() => bot.setControlState('sneak', false), 500);
        console.log('[AFK] Sneaked to stay active');
      } else if (action === 'look') {
        const yaw = Math.random() * Math.PI * 2;
        const pitch = (Math.random() - 0.5) * Math.PI;
        bot.look(yaw, pitch, false);
        console.log('[AFK] Looked around to stay active');
      }
    } catch (e) {}
  }, 30000);

  console.log('[AFK] Anti-AFK system started (every 30 seconds)');
}

function scheduleReconnect() {
  if (afkInterval) {
    clearInterval(afkInterval);
    afkInterval = null;
  }
  if (reconnectTimer) return;
  console.log(`[BOT] Reconnecting in ${RECONNECT_DELAY / 1000} seconds...`);
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    createBot();
  }, RECONNECT_DELAY);
}

createBot();

console.log('[BOT] AFK Bot started! Press Ctrl+C to stop.');
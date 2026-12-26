# Foghorn

A team word game for 4 to 20 players. The board is on the TV and every phone is a controller.

## Play at home

1. Install Node.js 18 or newer from https://nodejs.org (one time).
2. Unzip this folder on a computer that is on the same Wi-Fi as the phones.
3. Windows: double-click `start-windows.bat`. Mac or Linux: run `node server.js` in the folder. There is no `npm install`.
4. If Windows Firewall asks, allow Node on private networks. Phones cannot connect otherwise.
5. Open the TV screen in one of these ways:
   - In the TV's web browser, type the address the window shows, such as `http://192.168.1.20:1001/tv`.
   - Open that address in Chrome on the computer and cast the tab to the TV.
   - Plug the computer into the TV with HDMI and press `f` for full screen.
6. Press OK on the remote (or click) once for sound. Players scan the QR code.

The first player in is the host. Host controls are on their phone.

## Put it online (free)

The game needs a running Node server, so static hosts such as Netlify will not work. `render.yaml` holds the whole setup.

Live at https://foghorn.onrender.com (TV screen: https://foghorn.onrender.com/tv).

To release an update: push to `main`, then in the Render dashboard open **foghorn** and choose Manual Deploy, Deploy latest commit. A deploy closes open rooms, so do not do it mid-game.

To make every push deploy by itself, install the Render app on GitHub for this repo and reconnect the service to it.

A free server sleeps after 15 quiet minutes and takes up to a minute to wake. It stays awake while people are playing.

Run one instance only: rooms live in memory. A restart or a sleeping free instance closes open rooms.

Docker: `docker build -t foghorn . && docker run -p 1001:1001 -e HOST_IP=192.168.1.20 foghorn` (use your server's address).

## Install it on a phone

- Tap **Install the app** on the home screen or in the game menu.
- iPhone: works from your home Wi-Fi address. Share, then Add to Home Screen.
- Android: a full install needs `https`, so put the game online first. From a home address, Android only adds a browser shortcut.
- The icon remembers the address it was added from. If you play at home, reserve your computer's IP address in the router so it does not change.

## Settings

| Variable | Use |
| --- | --- |
| `PORT` | Port to listen on. Default 1001. On Linux, ports below 1024 need `sudo`, or set a higher one such as `PORT=3001`. |
| `HOST_IP` | Set this if the QR code shows the wrong network address. |
| `PUBLIC_URL` | Full public address, if you host behind a proxy. |

## Files

- `game.js`: rules. `server.js`: web server. `words.js`: word packs, easy to add to.
- `public/tv.*`: TV screen. `public/play.*`: phone screen. `public/sound.js`: music and effects (edit the note tables to change the tune). `public/scene.js`: sea, boats and particles.
- `public/icons.js`: crew names, colours and logos.
- `public/boats.js`: all 24 boats. Add an entry to the list and it shows up in the picker.
- `npm test` runs the rules tests.

QR code library: qrcode-generator by Kazuhiko Arase (MIT). Logos: game-icons.net by Lorc, Delapouite and contributors (CC BY 3.0). Fonts: Barlow Condensed and Saira Stencil One (SIL Open Font License).

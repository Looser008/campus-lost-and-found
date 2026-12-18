# Deploy the website online

The app runs on one server: Express serves the API and the built React files.
For a free online setup, use **MongoDB Atlas** (database) and **Render** (web server).

## Step 1: MongoDB Atlas (free database)

1. Sign up at https://www.mongodb.com/cloud/atlas and create a free **M0** cluster.
2. Create a database user (username and password). Save the password.
3. In Network Access, add `0.0.0.0/0` so Render can connect.
4. Click **Connect > Drivers** and copy the connection string. It looks like:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`
5. Add the database name before the `?`:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/lost_and_found?retryWrites=true&w=majority`

## Step 2: Render (free web server)

1. Sign up at https://render.com with your GitHub account.
2. Click **New > Web Service** and pick the repo `Looser008/campus-lost-and-found` (or **New > Blueprint**, Render reads `render.yaml`).
3. Use these settings:
   - Runtime: Node
   - Build command: `npm install --prefix server --include=dev && npm install --prefix client --include=dev && npm run build --prefix client`
   - Start command: `node server/index.js`
   - Instance type: Free
4. Add environment variables:
   - `MONGO_URI` = the Atlas connection string from Step 1
   - `JWT_SECRET` = any long random text
   - `CAMPUS_DOMAIN` = `student.nimsuniversity.org`
   - `ADMIN_EMAIL` = `nasxashu@gmail.com`
   - `NODE_ENV` = `production`
5. Click **Create Web Service** and wait for the deploy to finish.

## Step 3: Check it works

- Open `https://YOUR-APP.onrender.com/api/health`. It must show `{"ok":true,...}`.
- Open the home page. Sign up with `nasxashu@gmail.com`. That account becomes admin.
- Test one report, one claim and one chat message.

## Notes

- Free Render services sleep after 15 minutes of no visits. The first visit after sleep can take about 30 to 60 seconds.
- Files in `server/uploads` are lost when the service restarts or redeploys. Items and users in MongoDB stay safe. For permanent photos, move uploads to a cloud image service later.
- Local use stays the same: run `./start.sh` and open http://127.0.0.1:5000.
- Do not commit `server/.env`. On Render, set values in the dashboard.

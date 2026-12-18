#!/bin/bash
# Start MongoDB and the website. Open http://127.0.0.1:5000 after it starts.
cd "$(dirname "$0")"

if ! pgrep -x mongod >/dev/null; then
  echo "Starting MongoDB..."
  nohup mongod --dbpath /opt/homebrew/var/mongodb --bind_ip 127.0.0.1 --port 27017 > /tmp/lnf-mongod.log 2>&1 &
  sleep 2
fi

if pgrep -f "node index.js" >/dev/null; then
  echo "Server is already running."
else
  echo "Starting website server..."
  (cd server && nohup node index.js > /tmp/lnf-server.log 2>&1 &)
  sleep 2
fi

echo "Open: http://127.0.0.1:5000"

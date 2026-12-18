#!/bin/bash
# Stop the website server. MongoDB stays running.
pkill -f "node index.js" && echo "Server stopped." || echo "Server was not running."

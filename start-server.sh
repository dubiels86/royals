#!/bin/bash
cd /home/z/my-project
while true; do
  echo "Starting server at $(date)" >> /home/z/my-project/server-restarts.log
  node ./node_modules/.bin/next dev -p 3000 2>&1 | tee -a /home/z/my-project/next.log
  echo "Server died at $(date), restarting..." >> /home/z/my-project/server-restarts.log
  sleep 2
done

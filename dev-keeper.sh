#!/bin/bash
while true; do
  npx next dev -p 3000 2>&1 | tee -a dev.log
  sleep 1
done

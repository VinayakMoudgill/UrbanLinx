#!/usr/bin/env bash
# Stops everything started by run.sh
pkill -f "run.sh" 2>/dev/null
pkill -f "ts-node-dev" 2>/dev/null
pkill -f "next dev" 2>/dev/null
pkill -f "next-server" 2>/dev/null
docker stop urbanlinx-mysql >/dev/null 2>&1
echo "UrbanLinx stopped."

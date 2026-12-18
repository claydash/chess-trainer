#!/bin/zsh -l
cd "$(dirname "$0")"
exec node server.mjs --open

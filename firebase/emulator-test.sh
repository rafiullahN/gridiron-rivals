#!/bin/sh
# Only test loopback emulator endpoints, explicitly avoid local proxy dispatch.
export NO_PROXY=localhost,127.0.0.1 no_proxy=localhost,127.0.0.1
unset HTTP_PROXY HTTPS_PROXY ALL_PROXY WS_PROXY WSS_PROXY http_proxy https_proxy all_proxy ws_proxy wss_proxy NODE_USE_ENV_PROXY
exec timeout 65s node test-firebase.mjs

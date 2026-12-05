#!/bin/sh
set -eu
awk '/^MemAvailable:/ { found=1; if ($2 < 2500*1024) { print "FORJA: menos de 2,5 GiB disponíveis para iniciar o modelo" > "/dev/stderr"; exit 1 } } END { if (!found) exit 1 }' /proc/meminfo

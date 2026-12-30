#!/bin/sh
# Sube el número de versión de todos los archivos: correr antes de publicar cambios de código o estilos.
cd "$(dirname "$0")/.." || exit 1
n=$(( $(sed -nE 's/.*main\.js\?v=([0-9]+).*/\1/p' index.html) + 1 ))
sed -i '' -E "s/(\.(js|css))\?v=[0-9]+/\1?v=$n/g" index.html js/*.js
echo "versión $n"

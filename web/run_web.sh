#!/usr/bin/env bash

echo "COnstruyendo el servidor"
npm run build
npx ng test --watch=false
echo "Iniciando servidor web"

npm start
#!/usr/bin/env bash
set -euo pipefail

echo "Running Prisma migration..."
npx prisma migrate dev --name init

echo "Generating Prisma client..."
npx prisma generate

echo "Running database seed..."
npx ts-node prisma/seed.ts

echo "Database setup completed successfully."

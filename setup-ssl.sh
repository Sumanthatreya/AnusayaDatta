#!/bin/bash

# ============================================================
# SSL SETUP SCRIPT FOR LET'S ENCRYPT
# Run this on your EC2 instance after deployment
# ============================================================
# >>> CHANGE THESE TWO VARIABLES BELOW <<<
# ============================================================

set -e

# >>> CHANGE: Your domain name <<<
DOMAIN="testproject.com"

# >>> CHANGE: Your email for SSL certificate notifications <<<
EMAIL="your-email@example.com"

echo "=== SSL Setup for $DOMAIN ==="

# Create directories
mkdir -p certbot/conf certbot/www

# Step 1: Use initial nginx config (HTTP only)
echo "Step 1: Starting with HTTP-only config..."
cp frontend/nginx.init.conf frontend/nginx.prod.conf.bak
cp frontend/nginx.init.conf frontend/nginx.prod.conf

# Step 2: Start containers
echo "Step 2: Starting containers..."
docker-compose -f docker-compose.prod.yml up -d --build

# Wait for nginx to be ready
echo "Waiting for nginx to start..."
sleep 10

# Step 3: Get SSL certificate
echo "Step 3: Obtaining SSL certificate..."
docker-compose -f docker-compose.prod.yml run --rm certbot certonly \
    --webroot \
    --webroot-path=/var/www/certbot \
    --email $EMAIL \
    --agree-tos \
    --no-eff-email \
    -d $DOMAIN \
    -d www.$DOMAIN

# Step 4: Restore SSL nginx config
echo "Step 4: Enabling HTTPS..."
cp frontend/nginx.prod.conf.bak frontend/nginx.prod.conf
rm frontend/nginx.prod.conf.bak

# Step 5: Rebuild and restart frontend with SSL
echo "Step 5: Restarting with SSL enabled..."
docker-compose -f docker-compose.prod.yml up -d --build frontend

echo ""
echo "=== SSL Setup Complete! ==="
echo "Your site is now available at:"
echo "  https://$DOMAIN"
echo "  https://www.$DOMAIN"
echo ""
echo "Certificates will auto-renew via the certbot container."

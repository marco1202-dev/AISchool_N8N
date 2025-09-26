#!/bin/bash

# Deploy Frontend Script for AISchool_N8N_v1
# This script builds the frontend and restarts PM2

echo "🚀 Deploying AISchool_N8N_v1 Frontend..."

# Navigate to frontend directory
cd /root/AISchool_N8N_v1/frontend

# Build the frontend
echo "📦 Building frontend..."
npm run build

# Check if build was successful
if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    
    # Restart PM2 frontend process
    echo "🔄 Restarting frontend process..."
    pm2 restart ai-school-frontend
    
    # Reload Nginx to serve new files
    echo "🔄 Reloading Nginx..."
    systemctl reload nginx
    
    echo "🎉 Frontend deployment completed!"
    echo "🌐 Your changes are now live at https://evo.tr"
else
    echo "❌ Build failed! Please check the errors above."
    exit 1
fi



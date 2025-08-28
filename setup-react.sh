#!/bin/bash

echo "🚀 Setting up Eyüboğlu AI Agent System with React Frontend"

# Install backend dependencies
echo "📦 Installing backend dependencies..."
cd backend
npm install
cd ..

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
cd frontend
npm install
cd ..

echo "✅ Setup complete!"
echo ""
echo "To run the development servers:"
echo "  Backend: cd backend && npm run dev"
echo "  Frontend: cd frontend && npm run dev"
echo ""
echo "To build for production:"
echo "  cd frontend && npm run build"
echo ""
echo "The React frontend will be available at http://localhost:3000"
echo "The backend API will be available at http://localhost:5000"

#!/bin/bash

# Nirmaan Construction Marketplace Setup Script
echo "🏗️  Setting up Nirmaan Construction Marketplace..."
echo "=================================================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

# Check if MongoDB is running
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first."
    echo "   Local: mongod"
    echo "   Or use MongoDB Atlas cloud service"
fi

echo "📦 Installing dependencies..."

# Install root dependencies
echo "Installing root dependencies..."
npm install

# Install backend dependencies
echo "Installing backend dependencies..."
cd backend
npm install
cd ..

# Install mobile dependencies
echo "Installing mobile dependencies..."
cd mobile
npm install
cd ..

echo "🔧 Setting up environment..."

# Copy environment file if it doesn't exist
if [ ! -f backend/.env ]; then
    cp backend/.env.example backend/.env
    echo "✅ Created backend/.env file"
    echo "⚠️  Please update backend/.env with your configuration"
else
    echo "✅ backend/.env already exists"
fi

echo "🌱 Seeding database with sample data..."
cd backend
npm run seed
cd ..

echo "🎉 Setup completed successfully!"
echo ""
echo "🚀 To start the application:"
echo "   npm run dev          # Start both backend and mobile app"
echo "   npm run backend:dev  # Start only backend server"
echo "   npm run mobile:start # Start only mobile app"
echo ""
echo "📱 Test User Accounts:"
echo "   Homeowner: rajesh.kumar@example.com / password123"
echo "   Contractor: amit.singh@example.com / password123"
echo "   Skilled Worker: ravi.mistri@example.com / password123"
echo "   Helper: ramesh.helper@example.com / password123"
echo ""
echo "🌐 Backend API: http://localhost:5000"
echo "📱 Mobile App: Use Expo Go app to scan QR code"
echo ""
echo "Happy building! 🏗️"
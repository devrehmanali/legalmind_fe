#!/bin/bash
# Installation & Setup Script for Next.js 16 Islamic AI Frontend

echo "=========================================="
echo "🚀 NEXT.JS 16 ISLAMIC AI FRONTEND SETUP"
echo "=========================================="
echo ""

# Step 1: Navigate to app directory
echo "📂 Navigating to updated_app directory..."
cd updated_app || { echo "❌ Error: updated_app directory not found"; exit 1; }
echo "✅ Current directory: $(pwd)"
echo ""

# Step 2: Install dependencies
echo "📦 Installing dependencies (this may take 2-3 minutes)..."
if command -v pnpm &> /dev/null; then
    pnpm install
else
    echo "⚠️  pnpm not found, using npm instead..."
    npm install
fi

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi
echo "✅ Dependencies installed successfully"
echo ""

# Step 3: Setup environment
echo "⚙️  Setting up environment variables..."
if [ ! -f .env.local ]; then
    cp .env.example .env.local
    echo "✅ Created .env.local from .env.example"
    echo ""
    echo "⚠️  Important: Edit .env.local and set:"
    echo "   NEXT_PUBLIC_API_BASE_URL=http://your-backend-url:port"
    echo ""
else
    echo "✅ .env.local already exists"
fi
echo ""

# Step 4: Show available commands
echo "=========================================="
echo "✨ Setup Complete!"
echo "=========================================="
echo ""
echo "📚 Available Commands:"
echo ""
echo "  pnpm dev              - Start development server"
echo "  pnpm build            - Build for production"
echo "  pnpm start            - Run production server"
echo "  pnpm type-check       - Check TypeScript types"
echo "  pnpm lint             - Run ESLint"
echo "  pnpm format           - Format code"
echo ""
echo "🚀 To start development:"
echo ""
echo "  pnpm dev"
echo ""
echo "Then open: http://localhost:3000/en"
echo ""
echo "=========================================="
echo ""

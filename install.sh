#!/bin/bash

# Advanced Microservices Setup Script
# This script installs all dependencies for the microservices project

set -e  # Exit on error

echo "🚀 Installing dependencies for all microservices..."
echo ""

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to install dependencies for a service
install_service() {
    local service=$1
    echo -e "${BLUE}📦 Installing dependencies for $service...${NC}"
    cd "$service"
    npm install
    cd ..
    echo -e "${GREEN}✅ $service dependencies installed${NC}"
    echo ""
}

# Install dependencies for each service
install_service "api-gateway"
install_service "graphql-gateway"
install_service "auth-service"
install_service "order-service"
install_service "product-service"
install_service "notification-service"

echo -e "${GREEN}✅ All dependencies installed successfully!${NC}"
echo ""
echo "Next steps:"
echo "1. Configure OAuth2 credentials in auth-service/.env (optional)"
echo "2. Run: docker-compose up --build"
echo "3. Access Swagger UI: http://localhost:3000/api-docs"
echo "4. Access Jaeger UI: http://localhost:16686"
echo "5. Access Grafana: http://localhost:3004 (admin/admin)"
echo ""
echo "See SETUP.md for detailed instructions."

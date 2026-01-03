# Quick Setup Guide

Run the provided installation script to install all dependencies for all services:

```bash
chmod +x install.sh
./install.sh
```

Alternatively, you can install them manually:
```bash
for dir in api-gateway graphql-gateway auth-service order-service product-service notification-service; do (cd $dir && npm install); done
```


## Step 2: Configure OAuth2 (Optional)

If you want to test Google/GitHub login:

1. **Google OAuth2:**
   - Visit: https://console.cloud.google.com/
   - Create OAuth2 credentials
   - Redirect URI: `http://localhost:3000/auth/google/callback`
   
2. **GitHub OAuth2:**
   - Visit: https://github.com/settings/developers
   - Create OAuth App
   - Redirect URI: `http://localhost:3000/auth/github/callback`

3. Update `auth-service/.env` with your credentials

## Step 3: Start Services

```bash
docker-compose up --build
```

Wait 30-60 seconds for all services to initialize.

## Step 4: Verify Installation

Check all services are running:

```bash
# Health checks
curl http://localhost:3000/health  # API Gateway
curl http://localhost:4000/graphql # GraphQL Gateway (returns 400 if no query, but confirms it's up)
curl http://localhost:3001/health  # Auth Service
curl http://localhost:3002/health  # Order Service
curl http://localhost:3003/health  # Product Service

# Monitoring UIs
open http://localhost:3000/api-docs    # Swagger
open http://localhost:4000/graphql     # GraphQL Playground
open http://localhost:16686            # Jaeger
open http://localhost:9090             # Prometheus
open http://localhost:3004             # Grafana (admin/admin)
```

## Step 5: Test the System

### REST API Testing
```bash
# 1. Get CSRF token
curl http://localhost:3000/csrf-token

# 2. Register a user
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "testuser", "password": "test123", "email": "test@example.com"}'

# 3. Create a product
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Product", "price": 99.99, "stock": 100}'

# 4. Create an order (use product ID from step 3)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"userId": "user123", "productId": "1", "quantity": 2}'
```

### GraphQL API Testing
Run the automated GraphQL test script:
```bash
./test-graphql.sh
```

### Multi-tenancy Testing
Run the multi-tenancy validation script:
```bash
./test-multi-tenancy.sh
```

Or manually query via GraphQL Playground at `http://localhost:4000/graphql`.


## Common Issues

### Port Already in Use
```bash
# Find and kill process using port 3000
lsof -ti:3000 | xargs kill -9
# Find and kill process using port 4000
lsof -ti:4000 | xargs kill -9
```

### Docker Issues
```bash
# Clean restart
docker-compose down -v
docker system prune -f
docker-compose up --build
```

### Dependencies Not Installing
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

- Read the main [README.md](./README.md) for detailed documentation
- Explore the Swagger UI at http://localhost:3000/api-docs
- Explore the GraphQL Playground at http://localhost:4000/graphql
- View distributed traces in Jaeger
- Create custom Grafana dashboards
- Test OAuth2 social login flows

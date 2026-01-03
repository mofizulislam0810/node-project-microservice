# Node.js Microservices Project - Advanced Edition

A comprehensive microservices architecture demonstrating modern backend development practices with Node.js, featuring distributed tracing, circuit breakers, OAuth2 authentication, API documentation, and real-time monitoring.

## 🚀 Features

### Core Microservices
- **API Gateway** - Entry point with rate limiting, CSRF protection, circuit breakers, and WebSocket proxy
- **GraphQL Gateway** - Unified GraphQL interface for all microservices with Apollo Server
- **Auth Service** - JWT authentication + OAuth2 (Google & GitHub) with Multi-tenancy support
- **Order Service** - Order management with Redis caching and Kafka events
- **Product Service** - Product catalog with PostgreSQL, gRPC, and Elasticsearch search
- **Notification Service** - Event-driven notifications via Kafka and WebSockets

### Advanced Features ⭐
- **Distributed Tracing** - Jaeger integration with OpenTelemetry
- **Circuit Breakers** - Resilient service calls with Opossum
- **Health Checks** - Liveness and readiness probes
- **OAuth2 Social Login** - Google and GitHub authentication
- **API Documentation** - Interactive Swagger UI + GraphQL Playground
- **Monitoring** - Prometheus metrics + Grafana dashboards
- **Real-time Notifications** - WebSockets (Socket.io) integration
- **Advanced Search** - Elasticsearch integration for products
- **Multi-tenancy** - Data isolation using `X-Tenant-ID`
- **CI/CD Pipeline** - Automated workflows with GitHub Actions
- **Kubernetes Ready** - Full K8s manifests for deployment
- **API Versioning** - URL-based versioning (e.g., `/api/v1/...`) for all endpoints
- **Graceful Shutdown** - Proper resource cleanup

## 📊 Architecture

```
┌─────────────┐      ┌─────────────┐
│   Client    │◄────►│ WebSockets  │
└──────┬──────┘      └──────┬──────┘
       │                    │
┌──────▼────────────────────▼─────────────────┐
│          API Gateway (Port 3000)             │
│  • Rate Limiting • CSRF • Circuit Breakers   │
│  • Swagger UI • Metrics • Health Checks      │
└──────┬────────┬────────┬───────────────┬────┘
       │        │        │               │
       │  ┌─────▼────────▼───────┐       │
       │  │   GraphQL Gateway    │       │
       │  │     (Port 4000)      │       │
       │  └─────┬────────┬───────┘       │
       │        │        │               │
       ▼        ▼        ▼               ▼
┌──────┐ ┌──────┐ ┌──────┐      ┌──────────┐ ┌──────────┐
│ Auth │ │Order │ │Product│      │Notification│ │Elastic- │
│ :3001│ │:3002 │ │:3003  │      │  Service   │ │ search  │
└──┬───┘ └──┬───┘ └──┬────┘      └─────┬──────┘ └──────────┘
   │        │        │                 │
   ▼        ▼        ▼                 ▼
┌──────┐ ┌──────┐ ┌──────┐      ┌──────────┐
│MongoDB│ │Redis │ │PostgreSQL│  │  Kafka   │
└───────┘ └──────┘ └──────────┘  └──────────┘

        ┌──────────┐  ┌──────────┐  ┌──────────┐
        │  Jaeger  │  │Prometheus│  │ Grafana  │
        │  :16686  │  │  :9090   │  │  :3004   │
        └──────────┘  └──────────┘  └──────────┘
```

## 🛠️ Technology Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js, Apollo Server (GraphQL)
- **Databases**: MongoDB, PostgreSQL, Redis, Elasticsearch
- **Message Broker**: Apache Kafka
- **Communication**: REST, GraphQL, gRPC, WebSockets (Socket.io)

### Observability
- **Tracing**: Jaeger + OpenTelemetry
- **Metrics**: Prometheus + prom-client
- **Visualization**: Grafana
- **Logging**: Console (production: use ELK/Loki)

### Security & Auth
- **Authentication**: JWT, OAuth2 (Google, GitHub)
- **Protection**: CSRF tokens, Rate limiting
- **Session**: express-session

### Resilience
- **Circuit Breakers**: Opossum
- **Health Checks**: Custom endpoints
- **Graceful Shutdown**: Signal handling

## 📋 Prerequisites

- [Docker](https://www.docker.com/get-started) (v20+)
- [Docker Compose](https://docs.docker.com/compose/install/) (v2+)
- [Node.js](https://nodejs.org/) (v18+ for local development)

## 🚀 Quick Start

### 1. Clone and Setup

```bash
git clone <your-repo>
cd node-project
```

### 2. Configure OAuth2 (Optional)

To enable social login, create OAuth2 applications:

**Google OAuth2:**
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth2 credentials
5. Add authorized redirect URI: `http://localhost:3000/auth/google/callback`
6. Copy Client ID and Secret

**GitHub OAuth2:**
1. Go to [GitHub Developer Settings](https://github.com/settings/developers)
2. Create new OAuth App
3. Set callback URL: `http://localhost:3000/auth/github/callback`
4. Copy Client ID and Secret

Update `auth-service/.env`:
```bash
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
```

### 3. Start All Services

```bash
docker-compose up --build
```

Wait for all services to start (30-60 seconds). You should see:
- ✅ All databases connected
- ✅ Kafka consumer connected
- ✅ Services running on their ports

### 4. Access the Services

| Service | URL | Description |
|---------|-----|-------------|
| **API Gateway** | http://localhost:3000/api/v1 | Main REST entry point (v1) |
| **GraphQL Gateway** | http://localhost:4000/graphql | Unified GraphQL interface |
| **Swagger UI** | http://localhost:3000/api-docs | Interactive REST API docs |
| **Jaeger UI** | http://localhost:16686 | Distributed tracing |
| **Prometheus** | http://localhost:9090 | Metrics database |
| **Grafana** | http://localhost:3004 | Dashboards (admin/admin) |
| **Kibana** | http://localhost:5601 | Elasticsearch visualization |

## 📚 API Documentation

### GraphQL API

The GraphQL Gateway provides a unified interface for all services. You can access the GraphQL Playground at `http://localhost:4000/graphql`.

#### Example Query: Get Products
```graphql
query {
  products {
    id
    name
    price
    stock
  }
}
```

#### Example Mutation: Login
```graphql
mutation {
  login(username: "john", password: "secret123") {
    token
    user {
      id
      username
      email
    }
  }
}
```

### REST API (Authentication Endpoints)

#### Register User
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "john", "password": "secret123", "email": "john@example.com"}'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "john", "password": "secret123"}'
```

#### OAuth2 Login
- Google: Navigate to `http://localhost:3000/api/v1/auth/google`
- GitHub: Navigate to `http://localhost:3000/api/v1/auth/github`

#### Token Management
- **Refresh Token**: `POST /api/v1/auth/refresh` with `{"refreshToken": "..."}`
- **Logout**: `POST /api/v1/auth/logout` (requires Bearer token)
- **Get Profile**: `GET /api/v1/auth/me` (requires Bearer token)


### Order Endpoints

#### Create Order
```bash
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "x-csrf-token: <token>" \
  -d '{"userId": "user123", "productId": "1", "quantity": 2}'
```

#### Get Order
```bash
curl http://localhost:3000/api/v1/orders/<orderId>
```

### Product Endpoints

#### Create Product
```bash
curl -X POST http://localhost:3000/api/v1/products \
  -H "Content-Type: application/json" \
  -d '{"name": "Laptop", "price": 999.99, "stock": 50}'
```

#### Get All Products
```bash
curl http://localhost:3000/api/v1/products
```

#### Search Products (Elasticsearch)
```bash
curl http://localhost:3000/api/v1/products/search?q=Laptop
```

### Real-time Notifications (WebSockets)

Connect to the WebSocket server at `http://localhost:3000`.

**Example (Client-side):**
```javascript
const socket = io('http://localhost:3000');
socket.on('notification', (data) => {
  console.log('New notification:', data);
});
```

## 🏢 Multi-tenancy

The system supports multi-tenancy using a header-based approach. All requests should include the `X-Tenant-ID` header to ensure data isolation.

- **Header**: `X-Tenant-ID: <tenant-id>`
- **Example**: `X-Tenant-ID: tenant-a`

## ☸️ Kubernetes Deployment

The project includes Kubernetes manifests for production-grade deployment.

### 1. Setup Namespace and Secrets
```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/configmap.yaml
```

### 2. Deploy Infrastructure
```bash
kubectl apply -f k8s/infrastructure/
```

### 3. Deploy Services
```bash
kubectl apply -f k8s/services/
```

## 🔄 CI/CD Pipeline

Automated CI/CD is implemented using GitHub Actions. The workflow includes:
- **Linting**: Ensures code quality.
- **Testing**: Runs unit and integration tests.
- **Build**: Builds Docker images for all services.
- **Push**: Pushes images to Docker Hub (on main branch).

Workflow file: [.github/workflows/ci-cd.yml](.github/workflows/ci-cd.yml)

### Health & Monitoring

#### Health Checks
```bash
curl http://localhost:3000/api/v1/health
curl http://localhost:3001/health
curl http://localhost:3002/health
curl http://localhost:3003/health
```

#### Metrics
```bash
curl http://localhost:3000/api/v1/metrics
```

#### CSRF Token
```bash
curl http://localhost:3000/api/v1/csrf-token
```

## 📊 Monitoring & Observability

### Jaeger (Distributed Tracing)

1. Open http://localhost:16686
2. Select a service from dropdown
3. Click "Find Traces"
4. View end-to-end request flows across services

**Example Trace Flow:**
```
API Gateway → Auth Service → MongoDB
API Gateway → Order Service → Product Service (gRPC) → PostgreSQL
                           → Redis (cache)
                           → Kafka → Notification Service
```

### Prometheus (Metrics)

1. Open http://localhost:9090
2. Try these queries:
   - `rate(http_requests_total[5m])` - Request rate
   - `http_request_duration_seconds` - Response times
   - `orders_created_total` - Total orders
   - `cache_hits_total / (cache_hits_total + cache_misses_total)` - Cache hit rate

### Grafana (Dashboards)

1. Open http://localhost:3004
2. Login: `admin` / `admin`
3. Import dashboard from `grafana-dashboard.json`
4. View real-time metrics:
   - Request rates per service
   - Response time percentiles (p50, p95, p99)
   - Error rates
   - Cache performance
   - Business metrics (orders, notifications)

## 🔧 Development

### Local Development (without Docker)

1. **Start Infrastructure:**
```bash
docker-compose up mongo postgres redis kafka zookeeper jaeger prometheus grafana
```

2. **Install Dependencies:**
```bash
cd api-gateway && npm install
cd ../graphql-gateway && npm install
cd ../auth-service && npm install
cd ../order-service && npm install
cd ../product-service && npm install
cd ../notification-service && npm install
```

3. **Run Services:**
```bash
# Terminal 1
cd api-gateway && npm start

# Terminal 2
cd graphql-gateway && npm start

# Terminal 3
cd auth-service && npm start

# Terminal 4
cd order-service && npm start

# Terminal 5
cd product-service && npm start

# Terminal 6
cd notification-service && npm start
```

## 🧪 Testing

### Test GraphQL Gateway
Run the provided test script:
```bash
./test-graphql.sh
```

### Test Multi-tenancy
Run the multi-tenancy validation script:
```bash
./test-multi-tenancy.sh
```

### Test Circuit Breaker

1. Stop a service:
```bash
docker-compose stop auth-service
```

2. Make request:
```bash
curl http://localhost:3000/api/v1/auth/login
```

3. Observe fallback response:
```json
{"error": "Auth service is currently unavailable"}
```

4. Restart service:
```bash
docker-compose start auth-service
```

### Test Distributed Tracing

1. Create an order (triggers multiple services)
2. Open Jaeger UI
3. Search for traces from `api-gateway`
4. View the complete request flow

### Test Caching

1. Get an order (cache miss):
```bash
curl http://localhost:3000/api/v1/orders/<orderId>
```

2. Get same order again (cache hit - faster response)
3. Check metrics: `cache_hits_total` and `cache_misses_total`

## 🐛 Troubleshooting

### Services won't start
```bash
# Clean up and rebuild
docker-compose down -v
docker-compose up --build
```

### Kafka connection issues
```bash
# Ensure Kafka is ready before services
docker-compose up -d zookeeper kafka
sleep 30
docker-compose up
```

### Port conflicts
Check if ports are already in use:
```bash
lsof -i :3000  # API Gateway
lsof -i :4000  # GraphQL Gateway
lsof -i :27017 # MongoDB
lsof -i :9092  # Kafka
```

### View service logs
```bash
docker-compose logs -f api-gateway
docker-compose logs -f graphql-gateway
docker-compose logs -f auth-service
docker-compose logs -f order-service
```

## 📁 Project Structure

```
node-project/
├── api-gateway/          # REST Gateway
├── graphql-gateway/      # GraphQL Gateway
├── auth-service/         # Authentication & Users
├── order-service/        # Order Management
├── product-service/      # Product Catalog
├── notification-service/ # Real-time Notifications
├── k8s/                  # Kubernetes Manifests
├── docker-compose.yml    # Docker orchestration
├── prometheus.yml        # Prometheus config
└── grafana-dashboard.json # Grafana dashboard
```

## 🎓 Learning Topics Covered

✅ **Microservices Architecture**
✅ **API Gateway Pattern** (REST & GraphQL)
✅ **Service Discovery**
✅ **Distributed Tracing** (Jaeger + OpenTelemetry)
✅ **Circuit Breaker Pattern** (Opossum)
✅ **Health Checks & Readiness Probes**
✅ **OAuth2 & Social Login**
✅ **JWT Authentication**
✅ **Rate Limiting**
✅ **CSRF Protection**
✅ **Message Queues** (Kafka)
✅ **Caching** (Redis)
✅ **gRPC Communication**
✅ **WebSockets** (Socket.io)
✅ **Advanced Search** (Elasticsearch)
✅ **Multi-tenancy Support**
✅ **Kubernetes Deployment**
✅ **CI/CD Pipeline** (GitHub Actions)
✅ **Security Hardening** (Helmet.js)
✅ **Performance Testing** (k6)
✅ **Service Mesh** (Istio/Linkerd)
✅ **Automated Testing** (Jest, Supertest)
✅ **Multiple Databases** (MongoDB, PostgreSQL)

## 🚀 Next Steps

Consider adding:
- **Event Sourcing & CQRS**
- **Infrastructure as Code** (Terraform/Pulumi)
- **Serverless Functions** (AWS Lambda/Google Cloud Functions)
- **Feature Flags** (LaunchDarkly/Unleash)
- **Chaos Engineering** (Chaos Mesh/Gremlin)

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! This is a learning project showcasing modern backend practices.

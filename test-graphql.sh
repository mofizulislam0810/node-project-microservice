#!/bin/bash

# Configuration
GATEWAY_URL="http://localhost:4000/graphql"
TENANT_ID="tenant-123"

echo "Testing GraphQL Gateway..."

# 1. Register a user
echo "1. Registering user..."
REGISTER_MUTATION='mutation { register(username: "testuser", password: "password123", email: "test@example.com", tenantId: "'$TENANT_ID'") { message user { id username } accessToken } }'
REGISTER_RESPONSE=$(curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"$REGISTER_MUTATION\"}")
echo $REGISTER_RESPONSE | jq .

# 2. Login
echo -e "\n2. Logging in..."
LOGIN_MUTATION='mutation { login(username: "testuser", password: "password123", tenantId: "'$TENANT_ID'") { accessToken user { id username } } }'
LOGIN_RESPONSE=$(curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -d "{\"query\": \"$LOGIN_MUTATION\"}")
echo $LOGIN_RESPONSE | jq .

ACCESS_TOKEN=$(echo $LOGIN_RESPONSE | jq -r '.data.login.accessToken')

# 3. Get 'me'
echo -e "\n3. Getting 'me'..."
ME_QUERY='query { me { id username email tenantId } }'
curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$ME_QUERY\"}" | jq .

# 4. Create a product
echo -e "\n4. Creating product..."
CREATE_PRODUCT_MUTATION='mutation { createProduct(name: "Test Product", description: "A test product", price: 99.99, stock: 10, tenantId: "'$TENANT_ID'") { id name price } }'
CREATE_PRODUCT_RESPONSE=$(curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$CREATE_PRODUCT_MUTATION\"}")
echo $CREATE_PRODUCT_RESPONSE | jq .

PRODUCT_ID=$(echo $CREATE_PRODUCT_RESPONSE | jq -r '.data.createProduct.id')

# 5. Get all products
echo -e "\n5. Getting all products..."
PRODUCTS_QUERY='query { products { id name price stock } }'
curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$PRODUCTS_QUERY\"}" | jq .

# 6. Search products
echo -e "\n6. Searching products..."
SEARCH_QUERY='query { searchProducts(query: "Test") { id name price } }'
curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$SEARCH_QUERY\"}" | jq .

# 7. Create an order
echo -e "\n7. Creating order..."
USER_ID=$(echo $LOGIN_RESPONSE | jq -r '.data.login.user.id')
CREATE_ORDER_MUTATION='mutation { createOrder(userId: "'$USER_ID'", productId: "'$PRODUCT_ID'", quantity: 2, tenantId: "'$TENANT_ID'") { id userId productId quantity } }'
CREATE_ORDER_RESPONSE=$(curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$CREATE_ORDER_MUTATION\"}")
echo $CREATE_ORDER_RESPONSE | jq .

ORDER_ID=$(echo $CREATE_ORDER_RESPONSE | jq -r '.data.createOrder.id')

# 8. Get order by ID
echo -e "\n8. Getting order by ID..."
ORDER_QUERY='query { order(id: "'$ORDER_ID'") { id userId productId quantity } }'
curl -s -X POST $GATEWAY_URL \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: $TENANT_ID" \
  -d "{\"query\": \"$ORDER_QUERY\"}" | jq .

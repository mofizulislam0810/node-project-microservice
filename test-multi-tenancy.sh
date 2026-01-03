#!/bin/bash

# Multi-tenancy Verification Script

API_GATEWAY="http://localhost:3000"

echo "1. Registering users for different tenants..."

# Tenant A
echo "Registering user for Tenant A..."
REGISTER_A=$(curl -s -X POST $API_GATEWAY/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "user_a", "password": "password", "tenantId": "tenant-a"}')
echo $REGISTER_A
TOKEN_A=$(echo $REGISTER_A | grep -oP '(?<="accessToken":")[^"]*')

# Tenant B
echo "Registering user for Tenant B..."
REGISTER_B=$(curl -s -X POST $API_GATEWAY/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "user_b", "password": "password", "tenantId": "tenant-b"}')
echo $REGISTER_B
TOKEN_B=$(echo $REGISTER_B | grep -oP '(?<="accessToken":")[^"]*')

echo -e "\n2. Creating products for each tenant..."

# Create product for Tenant A
echo "Creating product for Tenant A..."
PRODUCT_A=$(curl -s -X POST $API_GATEWAY/products \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: tenant-a" \
  -d '{"name": "Product A", "description": "Description A", "price": 10.00}')
echo $PRODUCT_A
ID_A=$(echo $PRODUCT_A | grep -oP '(?<="id":)[^,]*')

# Create product for Tenant B
echo "Creating product for Tenant B..."
PRODUCT_B=$(curl -s -X POST $API_GATEWAY/products \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: tenant-b" \
  -d '{"name": "Product B", "description": "Description B", "price": 20.00}')
echo $PRODUCT_B
ID_B=$(echo $PRODUCT_B | grep -oP '(?<="id":)[^,]*')

echo -e "\n3. Verifying product isolation..."

echo "Tenant A fetching all products (should only see Product A):"
curl -s -X GET $API_GATEWAY/products \
  -H "X-Tenant-ID: tenant-a"

echo -e "\nTenant B fetching all products (should only see Product B):"
curl -s -X GET $API_GATEWAY/products \
  -H "X-Tenant-ID: tenant-b"

echo -e "\nTenant A trying to fetch Tenant B's product (should fail or return null):"
curl -s -X GET $API_GATEWAY/products/$ID_B \
  -H "X-Tenant-ID: tenant-a"

echo -e "\n4. Creating orders for each tenant..."

# Create order for Tenant A
echo "Creating order for Tenant A..."
ORDER_A=$(curl -s -X POST $API_GATEWAY/orders \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: tenant-a" \
  -d "{\"userId\": \"user_a_id\", \"productId\": \"$ID_A\", \"quantity\": 1}")
echo $ORDER_A
OID_A=$(echo $ORDER_A | grep -oP '(?<="orderId":")[^"]*')

# Create order for Tenant B
echo "Creating order for Tenant B..."
ORDER_B=$(curl -s -X POST $API_GATEWAY/orders \
  -H "Content-Type: application/json" \
  -H "X-Tenant-ID: tenant-b" \
  -d "{\"userId\": \"user_b_id\", \"productId\": \"$ID_B\", \"quantity\": 2}")
echo $ORDER_B
OID_B=$(echo $ORDER_B | grep -oP '(?<="orderId":")[^"]*')

echo -e "\n5. Verifying order isolation..."

echo "Tenant A fetching their order:"
curl -s -X GET $API_GATEWAY/orders/$OID_A \
  -H "X-Tenant-ID: tenant-a"

echo -e "\nTenant A trying to fetch Tenant B's order (should fail):"
curl -s -X GET $API_GATEWAY/orders/$OID_B \
  -H "X-Tenant-ID: tenant-a"

echo -e "\nVerification complete."

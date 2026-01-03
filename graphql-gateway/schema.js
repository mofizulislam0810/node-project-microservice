const { gql } = require('apollo-server-express');

const typeDefs = gql`
  type User {
    id: ID!
    username: String!
    email: String
    tenantId: String!
    createdAt: String
    updatedAt: String
  }

  type Product {
    id: ID!
    name: String!
    description: String
    price: Float!
    stock: Int!
    tenantId: String!
  }

  type Order {
    id: ID!
    userId: String!
    productId: String!
    quantity: Int!
    tenantId: String!
    status: String
    createdAt: String
  }

  type AuthResponse {
    message: String
    user: User
    accessToken: String
    refreshToken: String
  }

  type Query {
    me: User
    products: [Product]
    product(id: ID!): Product
    searchProducts(query: String!): [Product]
    orders: [Order]
    order(id: ID!): Order
  }

  type Mutation {
    login(username: String!, password: String!, tenantId: String!): AuthResponse
    register(username: String!, password: String!, email: String, tenantId: String!): AuthResponse
    createProduct(name: String!, description: String, price: Float!, stock: Int!, tenantId: String!): Product
    createOrder(userId: String!, productId: String!, quantity: Int!, tenantId: String!): Order
  }
`;

module.exports = typeDefs;

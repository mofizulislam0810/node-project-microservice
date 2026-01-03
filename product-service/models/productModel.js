const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

// Create table if not exists
const createTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS products (
            id SERIAL PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            description TEXT,
            price DECIMAL(10, 2) NOT NULL,
            tenant_id VARCHAR(100) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    try {
        await pool.query(query);
        console.log('Products table created or already exists');
    } catch (error) {
        console.error('Error creating products table:', error);
    }
};

const createProduct = async (name, description, price, tenant_id) => {
    const query = 'INSERT INTO products (name, description, price, tenant_id) VALUES ($1, $2, $3, $4) RETURNING *';
    const values = [name, description, price, tenant_id];
    const result = await pool.query(query, values);
    return result.rows[0];
};

const getAllProducts = async (tenant_id) => {
    const query = 'SELECT * FROM products WHERE tenant_id = $1';
    const result = await pool.query(query, [tenant_id]);
    return result.rows;
};

const getProductById = async (id, tenant_id) => {
    const query = 'SELECT * FROM products WHERE id = $1 AND tenant_id = $2';
    const result = await pool.query(query, [id, tenant_id]);
    return result.rows[0];
};

const updateProduct = async (id, name, description, price, tenant_id) => {
    const query = 'UPDATE products SET name = $1, description = $2, price = $3 WHERE id = $4 AND tenant_id = $5 RETURNING *';
    const values = [name, description, price, id, tenant_id];
    const result = await pool.query(query, values);
    return result.rows[0];
};

const deleteProduct = async (id, tenant_id) => {
    const query = 'DELETE FROM products WHERE id = $1 AND tenant_id = $2 RETURNING *';
    const result = await pool.query(query, [id, tenant_id]);
    return result.rows[0];
};

module.exports = {
    createTable,
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
};

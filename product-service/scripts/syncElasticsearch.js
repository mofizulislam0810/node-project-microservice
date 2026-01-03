const { Pool } = require('pg');
const esClient = require('../utils/elasticsearch');
require('dotenv').config();

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
});

const syncData = async () => {
    try {
        console.log('Starting data sync to Elasticsearch...');

        // Ensure index exists
        await esClient.createIndex();

        const query = 'SELECT * FROM products';
        const result = await pool.query(query);
        const products = result.rows;

        console.log(`Found ${products.length} products to sync.`);

        for (const product of products) {
            await esClient.indexProduct(product);
            console.log(`Indexed product: ${product.name}`);
        }

        console.log('Data sync completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('Error syncing data:', error);
        process.exit(1);
    }
};

syncData();

const { Client } = require('@elastic/elasticsearch');
require('dotenv').config();

const client = new Client({
    node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
});

const INDEX_NAME = 'products';

const createIndex = async () => {
    try {
        const exists = await client.indices.exists({ index: INDEX_NAME });
        if (!exists) {
            await client.indices.create({
                index: INDEX_NAME,
                body: {
                    mappings: {
                        properties: {
                            id: { type: 'integer' },
                            name: { type: 'text' },
                            description: { type: 'text' },
                            price: { type: 'float' },
                            created_at: { type: 'date' },
                        },
                    },
                },
            });
            console.log(`Index ${INDEX_NAME} created`);
        }
    } catch (error) {
        console.error('Error creating Elasticsearch index:', error);
    }
};

const indexProduct = async (product) => {
    try {
        await client.index({
            index: INDEX_NAME,
            id: product.id.toString(),
            body: {
                id: product.id,
                name: product.name,
                description: product.description,
                price: parseFloat(product.price),
                created_at: product.created_at,
            },
        });
    } catch (error) {
        console.error('Error indexing product:', error);
    }
};

const updateProductIndex = async (product) => {
    try {
        await client.update({
            index: INDEX_NAME,
            id: product.id.toString(),
            body: {
                doc: {
                    name: product.name,
                    description: product.description,
                    price: parseFloat(product.price),
                },
            },
        });
    } catch (error) {
        console.error('Error updating product index:', error);
    }
};

const deleteProductIndex = async (id) => {
    try {
        await client.delete({
            index: INDEX_NAME,
            id: id.toString(),
        });
    } catch (error) {
        console.error('Error deleting product index:', error);
    }
};

const searchProducts = async (query) => {
    try {
        const result = await client.search({
            index: INDEX_NAME,
            body: {
                query: {
                    multi_match: {
                        query: query,
                        fields: ['name', 'description'],
                    },
                },
            },
        });
        return result.hits.hits.map(hit => hit._source);
    } catch (error) {
        console.error('Error searching products:', error);
        return [];
    }
};

module.exports = {
    createIndex,
    indexProduct,
    updateProductIndex,
    deleteProductIndex,
    searchProducts,
};

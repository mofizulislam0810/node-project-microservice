const productModel = require('../models/productModel');
const esClient = require('../utils/elasticsearch');

const createProduct = async (req, res) => {
    try {
        const { name, description, price } = req.body;
        const tenant_id = req.header('X-Tenant-ID');
        if (!tenant_id) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }
        const newProduct = await productModel.createProduct(name, description, price, tenant_id);

        // Sync to Elasticsearch
        await esClient.indexProduct(newProduct);

        res.status(201).json(newProduct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getAllProducts = async (req, res) => {
    try {
        const tenant_id = req.header('X-Tenant-ID');
        if (!tenant_id) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }
        const products = await productModel.getAllProducts(tenant_id);
        res.status(200).json(products);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const getProductById = async (req, res) => {
    try {
        const tenant_id = req.header('X-Tenant-ID');
        if (!tenant_id) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }
        const product = await productModel.getProductById(req.params.id, tenant_id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }
        res.status(200).json(product);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const updateProduct = async (req, res) => {
    try {
        const { name, description, price } = req.body;
        const tenant_id = req.header('X-Tenant-ID');
        if (!tenant_id) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }
        const updatedProduct = await productModel.updateProduct(req.params.id, name, description, price, tenant_id);
        if (!updatedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Sync to Elasticsearch
        await esClient.updateProductIndex(updatedProduct);

        res.status(200).json(updatedProduct);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const tenant_id = req.header('X-Tenant-ID');
        if (!tenant_id) {
            return res.status(400).json({ error: 'X-Tenant-ID header is required' });
        }
        const deletedProduct = await productModel.deleteProduct(req.params.id, tenant_id);
        if (!deletedProduct) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Sync to Elasticsearch
        await esClient.deleteProductIndex(req.params.id);

        res.status(200).json({ message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

const searchProducts = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) {
            return res.status(400).json({ message: 'Search query is required' });
        }
        const results = await esClient.searchProducts(q);
        res.status(200).json(results);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

module.exports = {
    createProduct,
    getAllProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    searchProducts,
};

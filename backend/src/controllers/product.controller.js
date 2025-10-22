const productModel = require('../models/product.model');


async function createProduct(req, res) {

    const { image, title, price: { amount, currency }, description, category } = req.body;

    try {
        const newProduct = new productModel({
            image,
            title,
            price: {
                amount,
                currency
            },
            description,
            category
        });

        await newProduct.save();

        res.status(201).json({
            success: true,
            data: newProduct
        });
    } catch (error) {
        console.error("Error creating product:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
}

async function getitems(req, res) {
    try {
        const products = await productModel.findOne();
        res.status(200).json({
            success: true,
            data: products
        });
    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
}

module.exports = {
    createProduct,
    getitems
};
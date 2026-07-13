// src/controllers/productController.js
const upload = require("../middleware/upload"); 
const { Product, ProductImage } = require("../models"); // Import from index.js
const { Sequelize } = require("sequelize");
const { Op } = require("sequelize");


async function createProduct(req, res) {
    try {
        upload(req, res, async (err) => {
            if (err) {
                console.error("Multer Error:", err);
                return res.status(400).json({ message: "File upload error", error: err.message || err });
            }
            try {
                const { ...productData } = req.body;
                const files = req.files;
                if (productData.price < 0) {
                    return res.status(400).json({ message: "Price cannot be negative." });
                }
                const maxSortOrder = (await Product.max("sortOrder")) || 0;
                const newProduct = await Product.create({
                    ...productData,
                    sortOrder: maxSortOrder + 1,
                });
                if (files && files.length > 0) {
                    const imageRecords = files.map((file) => ({
                        imageUrl: `/uploads/images/${file.filename}`,
                        productId: newProduct.id,
                    }));
                    await ProductImage.bulkCreate(imageRecords);
                }
                const productWithImages = await Product.findByPk(newProduct.id, {
                    include: [
                        { model: ProductImage, as: "images" },
                    ],
                });
                res.status(201).json(productWithImages);
            } catch (error) {
                console.error("Error creating product:", error);
                res.status(500).json({ message: "Failed to create product", error: error.message });
            }
        });
    } catch (error) {
        console.error("Unexpected error in createProduct:", error);
        res.status(500).json({ message: "Unexpected error in createProduct", error: error.message });
    }
}

async function getProductById(req, res) {
    try {
        const { id } = req.params;
        const product = await Product.findByPk(id, {
            include: [
                { model: ProductImage, as: "images" },
            ],
        });
        if (!product) {
            return res.status(404).json({ message: "Product not found" });
        }
        res.status(200).json(product);
    } catch (error) {
        console.error(`Error fetching product with ID ${req.params.id}:`, error);
        res.status(500).json({ message: "Failed to fetch product", error: error.message });
    }
}

// Update an existing product by ID (ADMIN ONLY)


async function updateProduct(req, res) {
    try {
        upload(req, res, async (err) => {
            if (err) {
                console.error("Multer Error:", err);
                return res.status(400).json({ message: "File upload error", error: err.message || err });
            }
            const { id } = req.params;
            const { imagesToDelete,  ...productData } = req.body;
            const files = req.files;
            try {
                if (productData.price && productData.price < 0) {
                    return res.status(400).json({ message: "Price cannot be negative." });
                }
                const [updatedRows] = await Product.update({ ...productData }, {
                    where: { id: id },
                });
                if (updatedRows === 0) {
                    return res.status(404).json({ message: "Product not found" });
                }
                if (files && files.length > 0) {
                    const imageRecords = files.map((file) => ({
                        imageUrl: `/uploads/images/${file.filename}`,
                        productId: id,
                    }));
                    await ProductImage.bulkCreate(imageRecords);
                }
                if (Array.isArray(imagesToDelete) && imagesToDelete.length > 0) {
                    await ProductImage.destroy({
                        where: {
                            id: imagesToDelete,
                            productId: id
                        },
                    });
                }
                const updatedProduct = await Product.findByPk(id, {
                    include: [
                        { model: ProductImage, as: "images" },
                    ],
                });
                return res.status(200).json(updatedProduct);
            } catch (error) {
                console.error(`Error updating product with ID ${id}:`, error);
                res.status(500).json({ message: "Failed to update product", error: error.message });
            }
        });
    } catch (error) {
        console.error("Unexpected error in updateProduct:", error);
        res.status(500).json({ message: "Unexpected error in updateProduct", error: error.message });
    }
}

// Delete a product by ID (ADMIN ONLY)
async function deleteProduct(req, res) {
    try {
        const { id } = req.params;
        const deletedRows = await Product.destroy({
            where: { id: id },
        });
        if (deletedRows > 0) {
            return res.status(204).send();
        } else {
            return res.status(404).json({ message: "Product not found" });
        }
    } catch (error) {
        console.error(`Error deleting product with ID ${req.params.id}:`, error);
        res.status(500).json({ message: "Failed to delete product", error: error.message });
    }
}

async function searchProductsByName(req, res) {
    try {
        const { name } = req.query;
        if (!name) {
            return res.status(400).json({ message: "Please provide a search term." });
        }

        const products = await Product.findAll({
            where: {
                name: {
                    [Op.like]: `%${name}%` 
                },
            },
            order: [
                ["sortOrder", "ASC"],
                ["createdAt", "ASC"],
            ],
            include: {
                model: ProductImage,
                as: "images",
            },
        });

        if (!products || products.length === 0) {
            return res.status(404).json({ message: `No products found matching "${name}"` });
        }

        res.status(200).json(products);
    } catch (error) {
        console.error("Error searching products by name:", error);
        res.status(500).json({ message: "Failed to search products", error: error.message });
    }
}

//pagination
async function getAllProducts(req, res) {
    try {
        const { page = 1, limit = 6 } = req.query;
        const offset = (page - 1) * limit;
        const { count, rows: products } = await Product.findAndCountAll({
            limit: parseInt(limit),
            offset: offset,
            order: [
                ["sortOrder", "ASC"],
                ["createdAt", "ASC"],
            ],
            include: [
                { model: ProductImage, as: "images" },
            ],
        });
        res.status(200).json({
            totalItems: count,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            products: products,
        });
    } catch (error) {
        console.error("Error fetching all products with pagination:", error);
        res.status(500).json({ message: "Failed to fetch products with pagination", error: error.message });
    }
}

async function reorderProducts(req, res) {
    try {
        const { order } = req.body;

        if (!Array.isArray(order) || order.length === 0) {
            return res.status(400).json({
                message: "order must be a non-empty array of product IDs.",
            });
        }

        const transaction = await Product.sequelize.transaction();
        try {
            await Promise.all(
                order.map((id, index) =>
                    Product.update(
                        { sortOrder: index + 1 },
                        { where: { id }, transaction }
                    )
                )
            );
            await transaction.commit();
            res.status(200).json({ message: "Product order updated successfully." });
        } catch (err) {
            await transaction.rollback();
            throw err;
        }
    } catch (error) {
        console.error("Error reordering products:", error);
        res.status(500).json({
            message: "Failed to reorder products",
            error: error.message,
        });
    }
}

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  searchProductsByName,
  reorderProducts,
};

const upload = require("../middleware/uploadNewsImages");
const { NewsImage } = require("../models");
const fs = require("fs");
const path = require("path");

async function uploadSingleImage(req, res) {
    try {
        // Use the upload middleware with .single()
        upload(req, res, async (err) => {
            if (err) {
                console.error("Multer Error:", err);
                return res.status(400).json({ message: "File upload error", error: err.message || err });
            }

            try {
                const file = req.file;

                if (!file) {
                    return res.status(400).json({ message: "No file was uploaded." });
                }
               
                // Create a single record instead of a bulk creation
                const newImage = await NewsImage.create({
                    imageUrl: `/uploads/images/${file.filename}`,
                });
                
                res.status(201).json({ 
                    message: "Image uploaded successfully", 
                    image: newImage 
                });

            } catch (error) {
                console.error("Error uploading image:", error);
                res.status(500).json({ message: "Failed to upload image", error: error.message });
            }
        });
    } catch (error) {
        console.error("Unexpected error in uploadSingleImage:", error);
        res.status(500).json({ message: "Unexpected error in uploadSingleImage", error: error.message });
    }
}
// Function to get all images
async function getImages(req, res) {
    try {
        const images = await NewsImage.findAll();
        res.status(200).json(images);
    } catch (error) {
        console.error("Error fetching images:", error);
        res.status(500).json({ message: "Failed to fetch images", error: error.message });
    }
}

// Function to get a single image by its ID
async function getImageById(req, res) {
    try {
        const { id } = req.params;
        const image = await NewsImage.findByPk(id);

        // Check if an image was found
        if (!image) {
            return res.status(404).json({ message: "Image not found" });
        }
        res.status(200).json(image);
    } catch (error) {
        console.error("Error fetching image by ID:", error);
        res.status(500).json({ message: "Failed to fetch image", error: error.message });
    }
}
async function deleteImage(req, res) {
    try {
        const { id } = req.params;
        const image = await NewsImage.findByPk(id);

        if (!image) {
            return res.status(404).json({ message: "Image not found" });
        }
        const filePath = path.join(__dirname, '..', 'uploads', 'images', path.basename(image.imageUrl));
        fs.unlink(filePath, (err) => {
            if (err) {
                console.error("Error deleting file:", err);
            }
        });

        // Delete the record from the database
        const rowsDeleted = await NewsImage.destroy({
            where: { id },
        });

        if (rowsDeleted === 0) {
            return res.status(404).json({ message: "Image not found for deletion" });
        }

        // Send a successful response
        res.status(200).json({ message: "Image deleted successfully" });
    } catch (error) {
        console.error("Error deleting image:", error);
        res.status(500).json({ message: "Failed to delete image", error: error.message });
    }
}

module.exports = {
    uploadSingleImage,
    getImages,
    getImageById,
    deleteImage,
};

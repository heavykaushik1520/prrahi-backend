const Banner = require('../models/banner');
const { deleteOldImage } = require('./uploadController'); 

exports.getBanner = async (req, res) => {
  try {
    const banner = await Banner.findOne();
    if (!banner) {
      return res.status(404).json({ success: false, message: 'No banner found. Consider creating one.' });
    }
    res.json({ success: true, data: banner });
  } catch (error) {
    console.error('Error fetching banner:', error.message);
    res.status(500).json({ success: false, message: 'Error fetching banner', error: error.message });
  }
};

exports.updateBanner = async (req, res) => {
  try {
    const { heading, paragraph, imageUrl } = req.body; 

    if (!heading || !paragraph || !imageUrl) {
      return res.status(400).json({ success: false, message: 'All fields (heading, paragraph, imageUrl) are required.' });
    }

    let banner = await Banner.findOne();

    if (!banner) {
      
      banner = await Banner.create({ heading, paragraph, imageUrl });
      res.status(201).json({ success: true, message: 'Banner created successfully', data: banner });
    } else {
      // If a banner exists, update it
      const oldImageUrl = banner.imageUrl; // Get the old image URL BEFORE updating

      await banner.update({ heading, paragraph, imageUrl });

      
      if (oldImageUrl && oldImageUrl !== imageUrl) {
        await deleteOldImage(oldImageUrl); // Call the deletion function
      }
      res.json({ success: true, message: 'Banner updated successfully', data: banner });
    }
  } catch (error) {
    console.error('Error updating/creating banner:', error.message);
    res.status(500).json({ success: false, message: 'Failed to update banner', error: error.message });
  }
};

exports.createBanner = async (req, res) => {
  try {
    const { heading, paragraph, imageUrl } = req.body;

    if (!heading || !paragraph || !imageUrl) {
      return res.status(400).json({ success: false, message: 'All fields (heading, paragraph, imageUrl) are required.' });
    }

    const existingBanner = await Banner.findOne();
    if (existingBanner) {
      return res.status(409).json({ success: false, message: 'A banner already exists. Use the PUT /api/banner route to update it instead.' });
    }

    const banner = await Banner.create({ heading, paragraph, imageUrl });
    res.status(201).json({ success: true, message: 'Banner created successfully', data: banner });
  } catch (error) {
    console.error('Error creating banner:', error.message);
    res.status(500).json({ success: false, message: 'Failed to create banner', error: error.message });
  }
};

exports.deleteBanner = async (req, res) => {
  try {
    const banner = await Banner.findOne(); // Find the banner to get its image URL
    if (!banner) {
      return res.status(404).json({ message: 'No banner found to delete.' });
    }

    const deletedRows = await Banner.destroy({
      where: {}, // Delete all rows
    });

    if (deletedRows > 0) {
      await deleteOldImage(banner.imageUrl); // Delete the image file
      return res.status(204).send(); // 204 No Content
    } else {
      return res.status(404).json({ message: 'No banner found to delete.' });
    }
  } catch (error) {
    console.error('Error deleting banner:', error.message);
    res.status(500).json({ success: false, message: 'Failed to delete banner', error: error.message });
  }
};
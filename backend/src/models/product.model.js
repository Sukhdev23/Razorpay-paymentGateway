const mongoose = require('mongoose');


const productSchema = new mongoose.Schema({
image: {
    type: String,
    required: true
  },
  title: {
    type: String,
    required: true
  },
  price: {
    amount: {
        type: Number,
        min : 0,
    },
    currency: {
        type: String,
        enum: ['INR', 'USD', ],
        default: 'INR'
    }
  },
  description: {
    type: String,
    required: true
  },
    category: { 
    type: String,
    required: true
  }
});

const ProductModel = mongoose.model('Product', productSchema);

module.exports = ProductModel;

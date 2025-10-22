const mongoose = require('mongoose');


const paymentSchema = new mongoose.Schema({
  orderId: {
    type: String,
  },
  paymentId: {
    type: String,
  },
  signature:{
    type: String,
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
  currency: {
    type: String,
  },
  status: {
    type: String,
    default: 'pending',
    enum: ['pending', 'completed', 'failed'],
  },
});

const paymentModel = mongoose.model('Payment', paymentSchema);

module.exports = paymentModel;

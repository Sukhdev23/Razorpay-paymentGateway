const razorpay = require('razorpay');
const paymentModel = require('../models/payment.model');
const productModel = require('../models/product.model');

const instance = new razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
});

async function createOrder(req, res) {
    try {
        // Fetch a product to derive price/currency for the order
        const product = await productModel.findOne();

        if (!product || !product.price) {
            return res.status(404).json({
                success: false,
                message: 'No product found to create an order',
            });
        }

        const options = {
            amount: product.price.amount, // amount in the smallest currency unit
            currency: product.price.currency,
        };

        const order = await instance.orders.create(options);

        // Persist a pending payment record
        await paymentModel.create({
            orderId: order.id,
            price: {
                amount: order.amount / 100, // converting back to main currency unit
                currency: order.currency,
            },
            status: 'pending',
        });

        return res.status(201).json(order);
    } catch (error) {
        console.error('Error creating order:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error',
        });
    }
}

async function verifyPayment(req, res) {
      const { razorpayOrderId, razorpayPaymentId, signature } = req.body;
  const secret = process.env.RAZORPAY_KEY_SECRET

  try {
    const { validatePaymentVerification } = require('../../node_modules/razorpay/dist/utils/razorpay-utils.js')

    const result = validatePaymentVerification({ "order_id": razorpayOrderId, "payment_id": razorpayPaymentId }, signature, secret);
    if (result) {
      const payment = await paymentModel.findOne({ orderId: razorpayOrderId });
      payment.paymentId = razorpayPaymentId;
      payment.signature = signature;
      payment.status = 'completed';
      await payment.save();
      res.json({ status: 'success' });
    } else {
      res.status(400).send('Invalid signature');
    }
  } catch (error) {
    console.log(error);
    res.status(500).send('Error verifying payment');
  }
    
}

module.exports = {
    createOrder,
    verifyPayment,
};
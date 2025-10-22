require('dotenv').config();
const app = require('./src/app');
const connectdb = require('./src/db/db');
const productRouter = require('./src/routes/product.route');
const paymentRouter = require('./src/routes/payment.route');

connectdb()


app.use('/api/products', productRouter);
app.use('/api/payments', paymentRouter);





app.listen(3000, () => {
  console.log('Server is running on port 3000');
});
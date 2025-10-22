const exprees = require('express');
const router = exprees.Router();
const ProductModel = require('../controllers/product.controller');   



router.post('/', ProductModel.createProduct);
router.get('/getItems', ProductModel.getitems);
module.exports = router;
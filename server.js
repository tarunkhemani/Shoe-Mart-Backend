require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 5000; 

// --- MIDDLEWARE ---
app.use(cors());
// Increased limit to 50mb to allow uploading photos directly to Database (Base64)
app.use(bodyParser.json({ limit: '50mb' })); 
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

app.get('/', (req, res) => {
  res.send('Agra Shoe Mart Backend is Running!');
});

// --- MONGODB CONNECTION ---
// Replace 'your_connection_string' with your actual MongoDB URL if not using .env
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agra_shoe_mart';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// --- SCHEMAS & MODELS ---

// 1. User Schema
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'customer' }, // 'admin' or 'customer'
  joined: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// 2. Product Schema
const productSchema = new mongoose.Schema({
  name: String,
  category: String,
  retailPrice: Number,
  wholesalePrice: Number,
  moq: Number,
  stock: Number,
  sizes: [Number], // Array of numbers like [6, 7, 8]
  images: [String], // Array of image URLs or Base64 strings
  tag: String,
  createdAt: { type: Date, default: Date.now }
});
// Duplicate 'id' field to match Frontend expectation
productSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret) { delete ret._id; }
});
const Product = mongoose.model('Product', productSchema);

// 3. Order Schema
const orderSchema = new mongoose.Schema({
  orderId: String, // Visible ID like ORD-1234
  customer: {
    name: String,
    phone: String,
    address: String
  },
  items: Array, // Stores the cart items
  total: Number,
  type: String, // 'wholesale' or 'retail'
  status: { type: String, default: 'Pending' },
  date: { type: Date, default: Date.now }
});
const Order = mongoose.model('Order', orderSchema);

// --- API ROUTES ---

// 1. AUTHENTICATION
app.post('/api/auth/signup', async (req, res) => {
  const { name, phone, password } = req.body;
  try {
    const existingUser = await User.findOne({ phone });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Phone number already registered' });
    }
    const newUser = new User({ name, phone, password });
    await newUser.save();
    console.log(`New User: ${name}`);
    res.json({ success: true, user: newUser });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { phone, password } = req.body;
  try {
    // Admin Backdoor (Optional: You can also create a real admin user in DB)
    if (phone === 'admin' || phone === 'admin@agra.com') {
      return res.json({ success: true, user: { name: 'Store Owner', role: 'admin' } });
    }

    const user = await User.findOne({ phone, password });
    if (user) {
      res.json({ success: true, user });
    } else {
      res.status(401).json({ success: false, message: 'Invalid Credentials' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server Error' });
  }
});

// 2. PRODUCTS (CRUD)
app.get('/api/products', async (req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json(products);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

app.post('/api/products', async (req, res) => {
  try {
    const newProduct = new Product(req.body);
    await newProduct.save();
    res.json({ success: true, product: newProduct });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to add product' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const updatedProduct = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ success: true, product: updatedProduct });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

// 3. ORDERS
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find().sort({ date: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});

app.post('/api/orders', async (req, res) => {
  try {
    const newOrder = new Order({
      ...req.body,
      // Ensure date is set by server if not provided
      date: new Date()
    });
    await newOrder.save();
    console.log(`Order Placed: ${newOrder.orderId}`);
    res.json({ success: true, order: newOrder });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to place order' });
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
// const express = require('express');
// const cors = require('cors');
// const bodyParser = require('body-parser');

// const app = express();
// const PORT = 5000;

// // Middleware
// app.use(cors()); // Allow frontend to communicate
// app.use(bodyParser.json());

// // --- IN-MEMORY DATABASE (Replaces LocalStorage) ---
// // In a real production app, you would replace these arrays with MongoDB or MySQL calls.

// let users = []; // Stores registered users
// let orders = []; // Stores placed orders

// let products = [
//   { 
//     id: '1', 
//     name: 'Agra Classic Loafer', 
//     category: 'Men\'s Formal', 
//     retailPrice: 1499, 
//     wholesalePrice: 450, 
//     moq: 24, 
//     stock: 1000, 
//     sizes: [6,7,8,9,10], 
//     images: [
//       'https://images.unsplash.com/photo-1614252235316-8c857d38b5f4?q=80&w=800',
//       'https://images.unsplash.com/photo-1533867617858-e7b97e0605df?q=80&w=800'
//     ], 
//     tag: 'Best Seller' 
//   },
//   { id: '2', name: 'Genuine Leather Oxford', category: 'Office Wear', retailPrice: 2199, wholesalePrice: 750, moq: 12, stock: 500, sizes: [6,7,8,9,10], images: ['https://images.unsplash.com/photo-1478186172493-493ca852a743?q=80&w=800'], tag: 'Premium' },
//   { id: '3', name: 'Daily Soft Sandal', category: 'Women\'s Comfort', retailPrice: 899, wholesalePrice: 220, moq: 48, stock: 2000, sizes: [4,5,6,7,8], images: ['https://images.unsplash.com/photo-1543163521-1bf539c55dd2?q=80&w=800'], tag: 'High Demand' },
//   { id: '4', name: 'Rugged Chelsea Boot', category: 'Men\'s Boots', retailPrice: 2899, wholesalePrice: 950, moq: 12, stock: 300, sizes: [7,8,9,10,11], images: ['https://images.unsplash.com/photo-1608256246200-53e635b5b65f?q=80&w=800'], tag: 'New Arrival' },
// ];

// // --- ROUTES ---

// // 1. AUTHENTICATION
// app.post('/api/auth/signup', (req, res) => {
//   const { name, phone, password } = req.body;
  
//   // Check if user exists
//   if (users.find(u => u.phone === phone)) {
//     return res.status(400).json({ success: false, message: 'Phone number already registered' });
//   }

//   const newUser = { id: `USR-${Date.now()}`, name, phone, password, role: 'customer' };
//   users.push(newUser);
//   console.log(`New User Registered: ${name} (${phone})`);
//   res.json({ success: true, user: newUser });
// });

// app.post('/api/auth/login', (req, res) => {
//   const { phone, password } = req.body;

//   // Admin Backdoor
//   if (phone === 'admin' || phone === 'admin@agra.com') {
//     return res.json({ success: true, user: { id: 'admin', name: 'Store Owner', role: 'admin' } });
//   }

//   const user = users.find(u => u.phone === phone && u.password === password);
//   if (user) {
//     res.json({ success: true, user });
//   } else {
//     res.status(401).json({ success: false, message: 'Invalid credentials' });
//   }
// });

// // 2. PRODUCTS
// app.get('/api/products', (req, res) => {
//   res.json(products);
// });

// app.post('/api/products', (req, res) => {
//   const newProduct = req.body;
//   products.unshift(newProduct); // Add to top
//   res.json({ success: true, products });
// });

// app.put('/api/products/:id', (req, res) => {
//   const { id } = req.params;
//   const updatedData = req.body;
//   products = products.map(p => p.id === id ? updatedData : p);
//   res.json({ success: true, products });
// });

// app.delete('/api/products/:id', (req, res) => {
//   const { id } = req.params;
//   products = products.filter(p => p.id !== id);
//   res.json({ success: true, products });
// });

// // 3. ORDERS
// app.get('/api/orders', (req, res) => {
//   res.json(orders);
// });

// app.post('/api/orders', (req, res) => {
//   const newOrder = {
//     ...req.body,
//     id: `ORD-${Math.floor(Math.random() * 10000)}`,
//     date: new Date().toISOString(),
//     status: 'Pending'
//   };
//   orders.unshift(newOrder);
//   console.log(`New Order Placed: ${newOrder.id} - Total: ${newOrder.total}`);
//   res.json({ success: true, order: newOrder });
// });

// // Start Server
// app.listen(PORT, () => {
//   console.log(`✅ Agra Shoe Mart Backend running on http://localhost:${PORT}`);
// });
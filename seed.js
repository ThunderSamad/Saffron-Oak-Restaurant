require('dotenv').config();
const bcrypt = require('bcryptjs'), connectDB = require('./config/db');
const { User, Table, MenuItem } = require('./models');
(async () => {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || !process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    console.error('Missing required environment variables. Copy .env.example to .env and fill in all values.');
    process.exit(1);
  }
  if (process.env.ADMIN_PASSWORD.length < 12) {
    console.error('ADMIN_PASSWORD must be at least 12 characters. Choose a unique password.');
    process.exit(1);
  }
  await connectDB();
  if (!(await User.findOne({ role: 'admin' }))) await User.create({ name: 'Admin', email: process.env.ADMIN_EMAIL, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 10), role: 'admin' });
  // Upsert the restaurant's standard 14-table floor plan without deleting
  // existing tables or reservations. Existing table numbers keep their IDs.
  const floorPlan = [
    [1,2], [2,2], [3,2], [4,2],
    [5,4], [6,4], [7,4], [8,4], [9,4], [10,4], [11,4],
    [12,6], [13,6], [14,8]
  ];
  for (const [number, capacity] of floorPlan) {
    await Table.updateOne(
      { number },
      { $set: { capacity, active: true }, $setOnInsert: { number } },
      { upsert: true }
    );
  }
  if (!(await MenuItem.countDocuments())) await MenuItem.insertMany([
    { name: 'Bruschetta', category: 'Starters', description: 'Grilled bread, tomato, basil, olive oil', price: 220 },
    { name: 'Tomato Soup', category: 'Starters', description: 'Slow-roasted tomato with cream', price: 180 },
    { name: 'Paneer Tikka', category: 'Starters', description: 'Charred cottage cheese with mint chutney', price: 280 },
    { name: 'Margherita Pizza', category: 'Mains', description: 'Wood-fired, fresh mozzarella and basil', price: 420 },
    { name: 'Butter Chicken', category: 'Mains', description: 'Creamy tomato gravy with naan', price: 480 },
    { name: 'Veg Biryani', category: 'Mains', description: 'Fragrant basmati with seasonal vegetables', price: 360 },
    { name: 'Tiramisu', category: 'Desserts', description: 'Classic espresso-soaked layers', price: 240 },
    { name: 'Gulab Jamun', category: 'Desserts', description: 'Warm syrup-soaked dumplings', price: 160 },
    { name: 'Cold Coffee', category: 'Drinks', description: 'Chilled and blended', price: 150 },
    { name: 'Fresh Lime Soda', category: 'Drinks', description: 'Sweet or salted', price: 110 }]);
  console.log('Seed complete. Admin:', process.env.ADMIN_EMAIL); process.exit(0);
})();

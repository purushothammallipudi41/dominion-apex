const mongoose = require('mongoose');
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    // Connect to the high-availability proxy routers (mongos)
    // Example layout pointing to multiple routers for redundancy
    const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/dominion_apex';
    
    const conn = await mongoose.connect(mongoURI, {
      // Handle connection pool recycling natively to prevent socket leaks
      maxPoolSize: 50, // Maintain up to 50 socket connections
      minPoolSize: 10, // Keep 10 active at all times to handle burst traffic
      socketTimeoutMS: 45000, // Close sockets after 45s of inactivity
      serverSelectionTimeoutMS: 5000, // Timeout after 5s if router is unreachable
      family: 4 // Use IPv4
    });

    console.log(`[Database] MongoDB Cluster Connected via Router: ${conn.connection.host}`);
  } catch (err) {
    console.error(`[Database] Connection Error: ${err.message}`);
    // process.exit(1);
  }
};

module.exports = connectDB;


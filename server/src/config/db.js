import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]); // public DNS that answers the SRV lookup mongodb+srv needs
import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
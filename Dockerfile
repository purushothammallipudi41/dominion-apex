# Use stable Node.js image
FROM node:20-slim

# Set working directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy project files
COPY . .

# Expose game server port
EXPOSE 3000

# Start the game server
CMD ["node", "backend/server.js"]

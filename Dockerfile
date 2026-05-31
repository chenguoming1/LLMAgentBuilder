# Multi-stage build process for production LLM Agent Builder
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency configs first to leverage Docker layer caching
COPY package*.json ./

# Install base packages
RUN npm install

# Copy application code
COPY . .

# Compile application bundles (React Vite assets + esbuild server CJS)
RUN npm run build

# Runner stage
FROM node:20-alpine AS runner

WORKDIR /app

COPY package*.json ./

# Install only production dependencies to keep the image lightweight
RUN npm install --only=production

# Copy compiled bundles from builder stage
COPY --from=builder /app/dist ./dist

# Expose port 3000
EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000

# Run Express server bundle
CMD ["npm", "run", "start"]

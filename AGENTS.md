# KLOPP.ai: instructions for coding agents

Local-only MERN e-commerce app with an AI shopping assistant added in later phases.
The owner is learning Redis, vector search, RAG, agents and MCP.

## How to work
- Do ONE task at a time from the current phase, then stop for review.
- Before coding, say which files you will change. After coding, say how to test it.
- Explain any concept that is new (Redis, embeddings, MCP) in a few lines.
- Do not add features or packages from later phases.

## Stack
- server/: Node, Express, Mongoose, Zod, JWT in HTTP-only cookies, bcrypt, Helmet
- client/: React, Vite, Tailwind
- Docker: mongodb-atlas-local (MongoDB + vector search), Redis
- Later: Ollama (local model), MCP TypeScript SDK (works from JavaScript)

## Rules
- Validate every request with Zod.
- The user id and role come from the verified token, never from the request body.
- Check ownership on every order and cart query.
- Calculate prices and totals on the server.
- Public signup always creates a "customer". Admin comes from the seed script.
- Secrets go in .env (ignored by git); keep .env.example current.

## Roadmap
1. Store: auth, products, cart, orders   (done)
2. Redis: product cache, rate limiting   <- NEXT
3. Assistant: streaming chat, product-search tool (Ollama)
4. MCP server: narrow tools, permissions per role
5. RAG: embeddings and vector search over products, reviews, policies
6. Guardrails, token budgets, injection tests, logging

## Phase 1 tasks
1. Project skeleton, DB connection, GET /health
2. Auth: signup, login, logout, me; roles customer and admin (guest = not logged in)
3. Product model, seed script (about 30 products with real descriptions, plus one admin),
   list/search/detail; admin-only create, update, delete
4. Cart: add, update, remove
5. Orders: place from cart (no payment), check and reduce stock safely, list own orders
6. React pages: products, product detail, cart, login/signup, my orders

Phase 1 is done when a customer can sign up, search, add to cart, order and see the
order, and cannot see anyone else's.

## Store rules (keep server and UI in step)
See server/src/lib/pricing.js: 5 per product, delivery fee, coupons, cancel before shipping (lib/orderTracking.js), returns (lib/returns.js).

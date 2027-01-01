# KLOPP.ai

Local MERN store. An AI shopping assistant comes in later phases (see AGENTS.md).

## Run
    cp .env.example .env        # then set JWT_SECRET and the admin password
    docker compose up -d
    cd server && npm install && npm run images && npm run seed && npm run dev
    cd client && npm install && npm run dev     # second terminal

`npm run images` is optional. It downloads openly licensed photos; without it the
bundled illustrations are used.

## Store rules
- Max 5 of one product per order
- Free delivery over ₹499, otherwise ₹49
- Coupons: KLOPP10, WELCOME100
- Orders can be cancelled within 24 hours
- Only buyers can review
- Passwords need 8+ characters with a letter and a number (new signups)

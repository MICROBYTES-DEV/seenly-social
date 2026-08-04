# Seenly Social (Dencewance) - Open Source Client

Welcome to the official open-source client repository for **Seenly Social**. 

Similar to the architecture of projects like Telegram, this repository provides the complete frontend client code under an open-source license (GPL-3.0), while the core backend services remain proprietary.

## Architecture & Licensing

### Open Source Client (This Repository)
The code in this repository represents the UI, frontend logic, component structure, and local state management of the Seenly Social application. You are free to audit, modify, and build upon this client code in accordance with the `LICENSE.md`.

### Proprietary Backend
The backbone of Seenly Social—including the matchmaking algorithms, centralized hashtag/username management, real-time database, and content delivery network (CDN)—are proprietary systems operated by Microbytes. 

This open-source client is designed to interface exclusively with the official Seenly infrastructure. 

## Development & Build

This project is built using React and Vite. 

To run the client locally:
```bash
npm install
npm run dev
```

*Note: You will need official API keys to connect to the production backend.*

## Contributing
We welcome contributions to the UI, accessibility improvements, and performance optimizations. Please ensure all pull requests retain the copyright signatures located at the top of every source file.

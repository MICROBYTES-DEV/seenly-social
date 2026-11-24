# 🤝 Contributing to Seenly Social

Thank you for your interest in contributing to Seenly! We welcome contributions to our UI, accessibility, performance, and documentation.

---

## Code of Conduct

We are committed to providing a welcoming, inclusive, and harassment-free environment for all contributors. Please be respectful and constructive in all interactions.

---

## Development Workflow

1. **Fork the Repository**:
   Fork `https://github.com/MICROBYTES-DEV/seenly-social` to your GitHub account.

2. **Create a Feature Branch**:
   ```bash
   git checkout -b feature/amazing-feature
   ```

3. **Install Dependencies & Run Locally**:
   ```bash
   npm install
   npm run start
   ```

4. **Verify Production Build**:
   Ensure your changes compile cleanly without errors:
   ```bash
   npm run build
   ```

5. **Submit a Pull Request**:
   - Provide a clear description of your changes.
   - Reference any relevant issues.
   - Maintain copyright and license headers on modified source files.

---

## Coding Standards

- **React / JS**: Functional components with hooks and React.memo where appropriate.
- **Tailwind CSS**: Consistent styling adhering to Seenly's Royal Purple (`#3A125E`) and Ivory (`#FAF7EE`) theme.
- **A11y**: Ensure all interactive buttons have descriptive `aria-label` attributes and proper contrast.

# Contributing to E-Market

Thank you for your interest in contributing to **E-Market**! We welcome bug reports, feature enhancements, documentation improvements, and pull requests.

---

## 1. Code of Conduct

We are committed to providing a welcoming, inclusive, and harassment-free environment for everyone. Please be respectful, constructive, and collaborative in all discussions and code reviews.

---

## 2. Getting Started

1. **Fork the Repository** on GitHub to your personal account.
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/<your-username>/emarket-platform.git
   cd emarket-platform
   ```
3. **Install Dependencies**:
   ```bash
   # Backend
   cd server
   npm install

   # Frontend
   cd ../client
   npm install
   ```

---

## 3. Development Workflow

1. **Create a Topic Branch** from `main`:
   ```bash
   git checkout -b feature/your-feature-name
   # or
   git checkout -b fix/your-bug-fix
   ```

2. **Branch Naming Conventions**:
   * `feature/...` — for new capabilities or modules
   * `fix/...` — for bug fixes and patches
   * `docs/...` — for documentation additions
   * `refactor/...` — for code restructuring without behavioral change

3. **Make Your Changes**:
   * Follow existing JavaScript / React code style.
   * Maintain modularity across controllers, services, models, and routes.
   * Write clean, self-documenting code with comments where necessary.

---

## 4. Testing & Code Quality

Before submitting a Pull Request, ensure all tests and lint checks pass:

```bash
# In the server directory:
cd server

# 1. Run ESLint
npm run lint

# 2. Run the automated integration test suite
npm test
```

If you add new endpoints or features, please include corresponding test coverage in `server/tests/`.

---

## 5. Commit Guidelines

We recommend following [Conventional Commits](https://www.conventionalcommits.org/):

* `feat: add Cameroon mobile money (MTN MoMo) integration`
* `fix: correct zero-decimal currency calculation in Stripe`
* `docs: update academic presentation guide`
* `test: add unit tests for atomic inventory lock`
* `refactor: clean up React context providers`

---

## 6. Submitting a Pull Request (PR)

1. Push your branch to your GitHub fork:
   ```bash
   git push origin feature/your-feature-name
   ```
2. Navigate to the original repository on GitHub and click **"New Pull Request"**.
3. Fill out the PR template with:
   * **Description**: What does this PR do?
   * **Related Issues**: Link any corresponding issues.
   * **Testing Evidence**: Confirm tests pass (`npm test`).
4. Wait for code review feedback and make any requested revisions.

---

## Questions or Support?

Feel free to open an issue or reach out via GitHub discussions. Thank you for contributing to E-Market!

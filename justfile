# Run `just check` before you open a pull request. It stops at the first check that fails.

# Show the commands.
default:
    @just --list --unsorted

# Run all the checks. The quick ones are first.
check: deps versions validator fmt frontend clippy test types wasm
    @echo "just check: all checks passed"

# Install the npm packages if they are missing or older than package-lock.json.
[private]
deps:
    @[ node_modules/.package-lock.json -nt package-lock.json ] || npm ci --silent

# Make sure that all the version numbers agree.
versions:
    @node scripts/check-versions.mjs

# Make sure that the committed browser validator is not older than its source.
validator:
    @scripts/wasm-stamp.sh check

fmt:
    cargo fmt --all --check

# Run the frontend tests, the type check and the build.
frontend: deps
    npm test --silent --workspace=frontend
    npm run build --silent --workspace=frontend

clippy:
    cargo clippy -q --workspace --all-targets -- -D warnings

# Run the Rust tests. They also write the TypeScript types.
test:
    cargo test -q --workspace

# Make sure that the TypeScript types from the Rust tests are in git.
types: test
    #!/usr/bin/env bash
    set -euo pipefail
    # The second status column is empty when the file has no change outside the index.
    changed=$(git status --porcelain -- frontend/src/generated ':!frontend/src/generated/wasm' | grep -v '^[^?] ' || true)
    if [ -n "$changed" ]; then
        echo "The generated TypeScript types changed. Commit these files with the Rust change:" >&2
        echo "$changed" >&2
        exit 1
    fi

# Make sure that the browser validator compiles.
wasm:
    cargo build -q --release --target wasm32-unknown-unknown -p airband-wasm

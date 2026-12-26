#!/usr/bin/env sh
# Finds a committed browser validator that is older than its Rust source.
#
#   scripts/wasm-stamp.sh write   (build-wasm.sh does this)
#   scripts/wasm-stamp.sh check
#
# The stamp has a checksum of each source file and of the built files. A check
# that builds again and compares the bytes is not reliable: a different
# compiler gives different bytes from the same source. The stamp does not
# include the versions of the dependencies in Cargo.lock.
set -eu
cd "$(dirname "$0")/.."
stamp=frontend/src/generated/wasm/sources.sha256

sums() {
  {
    find crates/airband-config/src crates/airband-validate/src crates/airband-wasm/src -type f
    find frontend/src/generated/wasm -name 'airband_wasm*' -type f
  } | LC_ALL=C sort | xargs sha256sum
}

case "${1:-}" in
  write) sums > "$stamp" ;;
  check)
    if ! changed=$(sums | diff "$stamp" - 2>&1); then
      echo "The browser validator is older than its source. Run scripts/build-wasm.sh and commit the result." >&2
      echo "$changed" | awk '/^[<>]/ { print "  " $3 } /^diff:/' | sort -u >&2
      exit 1
    fi
    ;;
  *) echo "usage: $0 write|check" >&2; exit 2 ;;
esac

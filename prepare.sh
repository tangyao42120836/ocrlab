#!/usr/bin/env bash
set -euo pipefail
while IFS=$'\t' read -r digest name url; do
  target="site/vendor/$name"
  curl --fail --silent --show-error --location --retry 3 --max-time 180 "$url" -o "$target"
  printf '%s  %s\n' "$digest" "$target" | sha256sum --check
done < dependencies.tsv

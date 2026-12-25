set shell := ["bash", "-euo", "pipefail", "-c"]

lin := env_var_or_default("LIN", "lin")

fmt:
    {{lin}} fmt -w .

check:
    {{lin}} fmt --check .
    {{lin}} check --deny-warnings .

test:
    {{lin}} test --no-cache -v .

race:
    {{lin}} test --no-cache --race -v .

web:
    mkdir -p web/site/build
    {{lin}} build src/client --target wasm32-none -o web/site/build/engine.wasm

headless:
    mkdir -p out/jq
    {{lin}} run cmd/headless -- --verify-golden

golden:
    {{lin}} run cmd/headless -- --write-golden

wasm-smoke: web
    node tests/wasm_smoke.mjs

desktop:
    cd cmd/desktop && {{lin}} fetch . && {{lin}} fmt --check . && {{lin}} check --deny-warnings . && {{lin}} test --no-cache -v .

verify: check test race wasm-smoke headless desktop

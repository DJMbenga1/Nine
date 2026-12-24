set -e
export ZIG_LOCAL_CACHE_DIR=$PWD/cache/local ZIG_GLOBAL_CACHE_DIR=$PWD/cache/global
zig c++ -target wasm32-freestanding -O3 -std=c++17 -fno-exceptions -fno-rtti -nostdlib -fno-builtin -Wl,--no-entry -Wl,--export=think -Wl,--export=constrain -Wl,--export=setup -Wl,--export=db -Wl,--export=ready -Wl,--export=prior -Wl,--export=score -Wl,--export=depth -Wl,--export=searched -Wl,-z,stack-size=2097152 -o engine.wasm engine.cc
node -e "let m=new WebAssembly.Module(require('fs').readFileSync('engine.wasm'));console.log(WebAssembly.Module.imports(m),WebAssembly.Module.exports(m))"

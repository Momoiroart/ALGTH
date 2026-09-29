// Canary fixture: a module that fails while loading, with the synthetic marker in its error.
export {};
throw new Error(process.argv[3], { cause: process.argv[3] });

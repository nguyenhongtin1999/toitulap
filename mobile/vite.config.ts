import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
export default defineConfig({root:fileURLToPath(new URL('.',import.meta.url)),publicDir:'../public',plugins:[react()],resolve:{alias:{'next/image':fileURLToPath(new URL('shims/image.tsx',import.meta.url))},dedupe:['react','react-dom']},build:{outDir:'dist',emptyOutDir:true,target:'es2022',assetsInlineLimit:0},server:{host:'0.0.0.0',allowedHosts:['terminal.local']}});

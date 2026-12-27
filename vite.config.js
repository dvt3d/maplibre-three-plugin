import { defineConfig } from 'vite'
import dts from 'unplugin-dts/vite'

export default defineConfig(({ mode }) => ({
  plugins: [
    dts({
      tsconfigPath: './tsconfig.json',
      copyDtsFiles: true,
      bundleTypes: { extractorConfig: { newlineKind: 'lf' } },
    }),
  ],
  build: {
    target: 'es2022',
    emptyOutDir: true,
    copyPublicDir: false,
    minify: mode === 'release',
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rolldownOptions: {
      external: (id) => id === 'three' || id.startsWith('three/'),
    },
  },
}))

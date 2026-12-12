import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import {
  defineConfig,
  preprocessCSS,
  type Plugin,
  type ResolvedConfig,
} from 'vite';
import dts from 'vite-plugin-dts';

function packageStyles(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'lagrange-package-styles',
    apply: 'build',
    enforce: 'post',
    configResolved(resolved): void {
      config = resolved;
    },
    async generateBundle(_options, bundle): Promise<void> {
      const asset = bundle['styles.css'];
      if (!config.build.lib || asset?.type !== 'asset') {
        return;
      }

      const fontFaces: string[] = [];
      const result = await preprocessCSS(String(asset.source), 'styles.css', {
        ...config,
        css: {
          ...config.css,
          postcss: {
            plugins: [
              {
                postcssPlugin: 'lagrange-cascade-layer',
                Once(root, { AtRule }): void {
                  const layer = new AtRule({
                    name: 'layer',
                    params: 'lagrange',
                  });
                  root.each((node) => {
                    if (node.type === 'atrule' && node.name === 'font-face') {
                      fontFaces.push(node.toString());
                    } else if (node.type !== 'comment') {
                      layer.append(node.clone());
                    }
                  });
                  root.removeAll();
                  root.append(layer);
                },
              },
            ],
          },
        },
      });
      const noFonts = result.code;
      asset.source = `${fontFaces.join('\n')}\n${noFonts}`;
      this.emitFile({
        type: 'asset',
        fileName: 'styles.no-fonts.css',
        source: noFonts,
      });
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    vanillaExtractPlugin(),
    packageStyles(),
    dts({
      exclude: [
        'src/**/__stories__/**',
        'src/**/*.stories.tsx',
        'src/**/*.stories.css.ts',
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
      ],
      insertTypesEntry: true,
      tsconfigPath: './tsconfig.build.json',
    }),
  ],
  build: {
    lib: {
      entry: {
        index: resolve(import.meta.dirname, 'src/index.ts'),
        'theme-entry': resolve(import.meta.dirname, 'src/theme-entry.ts'),
      },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
      cssFileName: 'styles',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
  },
});

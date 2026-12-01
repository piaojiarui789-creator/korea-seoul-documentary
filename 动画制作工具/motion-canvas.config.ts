import {defineConfig} from 'vite';
import motionCanvas from '@motion-canvas/vite-plugin';

const canvasPlugin = typeof motionCanvas === 'function'
  ? motionCanvas
  : (motionCanvas as unknown as {default: typeof motionCanvas}).default;

export default defineConfig({
  plugins: [canvasPlugin({project: './motion-demo/project.ts'})],
  esbuild: {jsx: 'automatic', jsxImportSource: '@motion-canvas/2d'},
});

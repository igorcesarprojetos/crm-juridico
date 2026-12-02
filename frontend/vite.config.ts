import { defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import { jsx } from 'react/jsx-runtime';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3333',
    },
  },
});




// import { defineConfig, loadEnv } from 'vite';
// import react from '@vitejs/plugin-react';

// export default defineConfig(({ mode }) => {
//   const env = loadEnv(mode, process.cwd(), '');

//   return {
//     plugins: [react()],

//     server: {
//       proxy: {
//         '/api': {
//           target: env.URL,
//           changeOrigin: true,
//           secure: true,
//         },
//       },
//     },
//   };
// });





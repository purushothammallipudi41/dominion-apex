const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');
const TerserPlugin = require('terser-webpack-plugin');

module.exports = {
  mode: 'production',
  entry: './public/game.js', // Main entry point for the frontend engine
  output: {
    filename: 'main.[contenthash].js',
    path: path.resolve(__dirname, 'dist'),
    clean: true, // Cleans the /dist folder before each build
  },
  optimization: {
    minimize: true,
    minimizer: [
      new TerserPlugin({
        terserOptions: {
          compress: {
            drop_console: true, // Strip out all console.log lines for security and perf
            passes: 2, // Multiple passes for deeper optimization
            dead_code: true, // Aggressive tree-shaking
          },
          mangle: true, // Obfuscate variable names
        },
      }),
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: './public/index.html',
      filename: 'index.html',
      minify: {
        collapseWhitespace: true,
        removeComments: true,
        removeRedundantAttributes: true,
        useShortDoctype: true,
      }
    }),
    new HtmlWebpackPlugin({
        template: './public/admin.html',
        filename: 'admin.html',
        minify: {
          collapseWhitespace: true,
          removeComments: true,
        }
    }),
    new HtmlWebpackPlugin({
        template: './public/tournament.html',
        filename: 'tournament.html',
        minify: {
          collapseWhitespace: true,
          removeComments: true,
        }
    }),
    new CopyWebpackPlugin({
      patterns: [
        { 
          from: 'public', 
          to: '.', 
          globOptions: {
            ignore: ['**/index.html', '**/admin.html', '**/tournament.html', '**/game.js'], // Ignore files handled by HtmlWebpackPlugin and Webpack entry
          } 
        },
      ],
    }),
  ],
};
创新

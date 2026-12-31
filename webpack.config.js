// webpack.config.js
import path from "path";
import fs from "fs";
import HtmlWebpackPlugin from "html-webpack-plugin";
import webpack from "webpack";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load env once (frontend-safe vars only)
dotenv.config({ quiet: true });

const PUBLIC_ENV = {
  REACT_APP_PUBLIC_API_URL: process.env.REACT_APP_PUBLIC_API_URL,
  REACT_APP_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.REACT_APP_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY: process.env.REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY,
  REACT_APP_FIREBASE_API_KEY: process.env.REACT_APP_FIREBASE_API_KEY || "",
  REACT_APP_FIREBASE_AUTH_DOMAIN: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "",
  REACT_APP_FIREBASE_PROJECT_ID: process.env.REACT_APP_FIREBASE_PROJECT_ID || "",
  REACT_APP_FIREBASE_STORAGE_BUCKET: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "",
  REACT_APP_FIREBASE_MESSAGING_SENDER_ID: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "",
  REACT_APP_FIREBASE_APP_ID: process.env.REACT_APP_FIREBASE_APP_ID || "",
  REACT_APP_FIREBASE_VAPID_KEY: process.env.REACT_APP_FIREBASE_VAPID_KEY || "",
};

// 🔐 Safety check
Object.entries({
  REACT_APP_PUBLIC_API_URL: PUBLIC_ENV.REACT_APP_PUBLIC_API_URL,
  REACT_APP_PUBLIC_STRIPE_PUBLISHABLE_KEY: PUBLIC_ENV.REACT_APP_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY: PUBLIC_ENV.REACT_APP_PUBLIC_GOOGLE_MAPS_API_KEY,
}).forEach(([key, value]) => {
  if (!value) {
    throw new Error(`❌ Missing environment variable: ${key}`);
  }
});

export default (_env, argv) => {
  const isProd = argv?.mode === "production";
  return {
  entry: "./src/index.tsx",

  output: {
    path: path.resolve(__dirname, "dist"),
    filename: isProd ? "bundle.[contenthash].js" : "bundle.js",
    assetModuleFilename: "assets/[hash][ext][query]",
    clean: isProd,
    publicPath: "/",
  },

  module: {
    rules: [
      // TS / JS
      {
        test: /\.[jt]sx?$/,
        exclude: /node_modules/,
        use: "babel-loader",
      },

      // Images
      {
        test: /\.(png|jpe?g|gif|svg)$/i,
        type: "asset/resource",
      },

      // CSS
      {
        test: /\.css$/i,
        oneOf: [
          {
            exclude: /node_modules/,
            use: [
              "style-loader",
              "css-loader",
              "postcss-loader",
            ],
          },
          {
            include: /node_modules/,
            use: ["style-loader", "css-loader"],
          },
        ],
      },
    ],
  },

  resolve: {
    extensions: [".tsx", ".ts", ".js"],
    fallback: {
      process: "process/browser",
      buffer: "buffer",
      util: "util",
      crypto: false,
      stream: false,
      fs: false,
    },
  },

  plugins: [
    new HtmlWebpackPlugin({
      template: "./public/index.html",
    }),

    // ✅ Expose ONLY safe public env vars
    new webpack.DefinePlugin({
      "process.env": JSON.stringify(PUBLIC_ENV),
    }),

    // Webpack 5 polyfills
    new webpack.ProvidePlugin({
      Buffer: ["buffer", "Buffer"],
    }),

    // Copy Firebase service worker to dist/ on production build
    {
      apply(compiler) {
        compiler.hooks.afterEmit.tap("CopyFirebaseSwPlugin", () => {
          const src = path.resolve(__dirname, "public/firebase-messaging-sw.js");
          const dest = path.resolve(__dirname, "dist/firebase-messaging-sw.js");
          if (fs.existsSync(src)) {
            fs.copyFileSync(src, dest);
          }
        });
      },
    },
  ],

  watchOptions: {
    ignored: /node_modules|dist/,
  },

  devServer: {
    static: {
      directory: path.join(__dirname, "public"),
    },
    client: {
      logging: "none",
    },
    headers: {
      "Cache-Control": "no-store",
    },
    port: 4007,
    open: true,
    historyApiFallback: true,
  },

  mode: "development",
};
};

import { mergeConfig, type UserConfig } from 'vite';
import { readFile } from 'node:fs/promises';

// Strapi 5.36.1 hard-codes the 401 redirect to /admin/auth/login; point it at ADMIN_PATH instead.
const STRAPI_STORE_CONFIGURE_RE = /@strapi[\\/]admin[\\/].*[\\/]core[\\/]store[\\/]configure\.m?js$/;
const HARDCODED_LOGIN = "window.location.href = '/admin/auth/login';";
const ADMIN_PATH_LOGIN =
    "window.location.href = `${String(process.env.ADMIN_PATH || '/admin').replace(/\\/+$/, '')}/auth/login`;";
const rewriteAdminLogin = (code: string) => code.split(HARDCODED_LOGIN).join(ADMIN_PATH_LOGIN);

export default (config: UserConfig) => {
    // Important: always return the modified config
    return mergeConfig(config, {
        plugins: [
            {
                name: 'scalex-admin-login-path',
                enforce: 'pre',
                transform(code: string, id: string) {
                    if (!STRAPI_STORE_CONFIGURE_RE.test(id.split('?')[0])) return null;
                    return { code: rewriteAdminLogin(code), map: null };
                },
            },
        ],
        // Dev pre-bundles @strapi/admin with esbuild, which skips Vite transform hooks.
        optimizeDeps: {
            esbuildOptions: {
                plugins: [
                    {
                        name: 'scalex-admin-login-path',
                        setup(build) {
                            build.onLoad({ filter: STRAPI_STORE_CONFIGURE_RE }, async (args) => ({
                                contents: rewriteAdminLogin(await readFile(args.path, 'utf8')),
                                loader: 'js',
                            }));
                        },
                    },
                ],
            },
        },
        resolve: {
            alias: {
                '@': '/src',
            },
        },
        define: {
            ...(config.define || {}),
            'import.meta.env.SCALEX_FRONTEND_URL': JSON.stringify(process.env.FRONTEND_URL || ''),
        },
        server: {
            allowedHosts: ['scalex.local', 'localhost'],
            strictPort: true,
            hmr: {
                protocol: 'ws',
                host: 'localhost',
                port: 5173,
            },
            // watchIgnoreFiles in config/admin.ts only covers chokidar (server restart).
            // Vite root is project cwd — ignore non-Admin runtime/output trees so disk
            // writes (suite, logs, uploads, imports, type regen, frontend) do not full-reload Admin.
            watch: {
                ignored: [
                    '**/Automation-Testing/**',
                    '**/graphify-out/**',
                    '**/logs/**',
                    '**/public/**',
                    '**/types/**',
                    '**/Data-Import-Manager/**',
                    '**/frontend/**',
                    '**/docs/**',
                    '**/scratch/**',
                    '**/venv/**',
                    '**/.venv/**',
                    '**/CLAUDE.md',
                    '**/bureau-data-extraction/integrations/**',
                    '**/__pycache__/**',
                ],
            },
        },
    });
};

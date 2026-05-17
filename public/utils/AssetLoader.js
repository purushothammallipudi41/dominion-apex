/**
 * AssetLoader.js
 * Singleton Asset Cache Manager for HTML5 Canvas engine optimization.
 */
class AssetLoaderManager {
    constructor() {
        if (AssetLoaderManager.instance) {
            return AssetLoaderManager.instance;
        }
        this.imagePool = new Map(); // Maps assetUrl -> HTMLImageElement
        AssetLoaderManager.instance = this;
    }

    /**
     * Preloads a batch of assets asynchronously.
     * @param {string[]} assetUrlArray 
     * @returns {Promise}
     */
    async preloadAssetBatch(assetUrlArray) {
        const loadPromises = assetUrlArray.map(url => this.loadImage(url));
        return Promise.all(loadPromises);
    }

    /**
     * Loads a single image and caches it.
     * @param {string} url 
     * @returns {Promise<HTMLImageElement>}
     */
    loadImage(url) {
        if (this.imagePool.has(url)) {
            return Promise.resolve(this.imagePool.get(url));
        }

        return new Promise((resolve, reject) => {
            const img = new Image();
            img.src = url;
            img.onload = () => {
                this.imagePool.set(url, img);
                resolve(img);
            };
            img.onerror = () => {
                console.error(`[AssetLoader] Failed to load: ${url}`);
                // Return a transparent fallback instead of rejecting to keep batch moving
                const fallback = new Image();
                fallback.src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
                this.imagePool.set(url, fallback);
                resolve(fallback);
            };
        });
    }

    /**
     * Retrieves a cached asset.
     * @param {string} url 
     * @returns {HTMLImageElement|null}
     */
    get(url) {
        return this.imagePool.get(url) || null;
    }

    getLoadedCount() {
        return this.imagePool.size;
    }
}

window.AssetLoader = new AssetLoaderManager();

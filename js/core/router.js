// ============================================
// CognifyOS – SPA Router
// ============================================

const Router = (() => {
    const routes = new Map();
    let currentRoute = null;
    let contentContainer = null;
    const middleware = [];

    // Register a route
    function register(path, handler) {
        routes.set(path, handler);
    }

    // Register multiple routes
    function registerAll(routeMap) {
        Object.entries(routeMap).forEach(([path, handler]) => {
            routes.set(path, handler);
        });
    }

    // Add middleware
    function use(fn) {
        middleware.push(fn);
    }

    // Initialize router
    function init(container) {
        contentContainer = container;

        // Listen for nav clicks
        document.addEventListener('click', (e) => {
            const link = e.target.closest('[data-route]');
            if (link) {
                e.preventDefault();
                const path = link.dataset.route;
                navigate(path);
            }
        });

        // Handle browser back/forward
        window.addEventListener('popstate', (e) => {
            const path = e.state?.path || 'dashboard';
            loadRoute(path, false);
        });

        // Load initial route
        const initial = window.location.hash.slice(1) || 'dashboard';
        navigate(initial);
    }

    // Navigate to a route
    function navigate(path) {
        if (path === currentRoute) return;
        window.history.pushState({ path }, '', `#${path}`);
        loadRoute(path, true);
    }

    // Load a route
    async function loadRoute(path, isNew) {
        const handler = routes.get(path);
        if (!handler) {
            console.warn(`[Router] Route not found: ${path}`);
            loadRoute('dashboard', false);
            return;
        }

        // Run middleware
        for (const fn of middleware) {
            const result = await fn(path, currentRoute);
            if (result === false) return; // Middleware blocked navigation
        }

        const previousRoute = currentRoute;
        currentRoute = path;

        // Update active nav state
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.route === path);
        });

        // Animate out old content
        if (contentContainer && isNew) {
            contentContainer.style.opacity = '0';
            contentContainer.style.transform = 'translateY(8px)';
        }

        // Short delay for animation
        await new Promise(resolve => setTimeout(resolve, 150));

        // Render new content
        if (contentContainer) {
            try {
                const content = await handler();
                if (typeof content === 'string') {
                    contentContainer.innerHTML = content;
                } else if (content instanceof HTMLElement) {
                    contentContainer.innerHTML = '';
                    contentContainer.appendChild(content);
                }
            } catch (err) {
                console.error(`[Router] Error loading route "${path}":`, err);
                contentContainer.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">⚠️</div>
            <h3 class="empty-state-title">Something went wrong</h3>
            <p class="empty-state-desc">Failed to load this page. Please try again.</p>
          </div>
        `;
            }

            // Animate in new content
            requestAnimationFrame(() => {
                contentContainer.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                contentContainer.style.opacity = '1';
                contentContainer.style.transform = 'translateY(0)';
            });
        }

        // Dispatch route change event
        window.dispatchEvent(new CustomEvent('routechange', {
            detail: { path, previousRoute }
        }));
    }

    // Get current route
    function getCurrent() {
        return currentRoute;
    }

    return {
        register,
        registerAll,
        use,
        init,
        navigate,
        getCurrent,
    };
})();

export default Router;

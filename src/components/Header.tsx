import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type NavRoute = 'home' | 'categories' | 'hot-deals' | 'products' | 'about';

interface HeaderProps {
  activeRoute: NavRoute;
  onNavigate: (path: string) => void;
}

export function Header({ activeRoute, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { id: NavRoute; label: string; path: string }[] = [
    { id: 'home', label: 'Home', path: '/' },
    { id: 'categories', label: 'Categories', path: '/categories' },
    { id: 'hot-deals', label: 'Hot Deals', path: '/hot-deals' },
    { id: 'products', label: 'All Products', path: '/products' },
    { id: 'about', label: 'About', path: '/about' },
  ];

  const handleLinkClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-stone-200/80">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('/');
          }}
          className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C4D] rounded-sm"
        >
          NicheHaven
        </a>

        {/* Zone 2: 4 Clean Single-Line Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <a
                key={item.id}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.path);
                }}
                className={`py-1 whitespace-nowrap shrink-0 border-b transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C4D] ${
                  isActive
                    ? 'text-[#0F5C4D] border-[#0F5C4D]'
                    : 'text-[#57534E] border-transparent hover:text-[#1C1917] hover:border-stone-300'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('/categories')}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0F5C4D] rounded-lg hover:bg-[#0B473B] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F5C4D]"
          >
            Explore Categories
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#1C1917] hover:bg-stone-200/60 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF9F7] px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.path);
              }}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] flex items-center ${
                activeRoute === item.id
                  ? 'bg-[#0F5C4D]/10 text-[#0F5C4D]'
                  : 'text-[#57534E] hover:bg-stone-200/50 hover:text-[#1C1917]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </header>
  );
}

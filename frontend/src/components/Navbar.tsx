import { Menu, Search, X } from 'lucide-react';
import type { ActiveModal } from '../types/duplix';

interface NavbarProps {
  mobileMenuOpen: boolean;
  onToggleMobileMenu: () => void;
  onOpenModal: (modal: Exclude<ActiveModal, null>) => void;
  onResetHero: () => void;
}

const NAV_ITEMS: { label: string; modal: Exclude<ActiveModal, null>; delayMs: number }[] = [
  { label: 'Files', modal: 'vault', delayMs: 100 },
  { label: 'Upload', modal: 'upload', delayMs: 150 },
  { label: 'How It Works', modal: 'architecture', delayMs: 200 },
  { label: 'API Docs', modal: 'api', delayMs: 250 },
];

export function Navbar({
  mobileMenuOpen,
  onToggleMobileMenu,
  onOpenModal,
  onResetHero,
}: NavbarProps) {
  return (
    <>
      <header className="relative z-50 flex items-center justify-between px-4 sm:px-6 md:px-12 py-4 md:py-6">
        <button
          type="button"
          onClick={onResetHero}
          className="animate-blur-fade-up h-8 md:h-10 flex items-center text-xl md:text-2xl font-semibold tracking-tight text-white hover:text-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          style={{ animationDelay: '0ms' }}
        >
          DUPLIX
        </button>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-8 text-sm text-white"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onOpenModal(item.modal)}
              className="animate-blur-fade-up text-sm hover:text-gray-300 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              style={{ animationDelay: `${item.delayMs}ms` }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onOpenModal('search')}
            className="animate-blur-fade-up hidden sm:inline-flex items-center gap-2 rounded-full liquid-glass px-4 md:px-6 py-2 text-sm text-white hover:text-gray-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            style={{ animationDelay: '350ms' }}
            aria-label="Search files"
          >
            <Search size={18} />
            <span>Search files</span>
          </button>

          <button
            type="button"
            onClick={onToggleMobileMenu}
            className="animate-blur-fade-up lg:hidden flex items-center justify-center w-10 h-10 rounded-full liquid-glass text-white cursor-pointer shrink-0"
            style={{ animationDelay: '350ms' }}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            <span className="relative w-5 h-5 flex items-center justify-center">
              <Menu
                size={18}
                className={`absolute transition-all duration-500 ease-out ${
                  mobileMenuOpen ? 'rotate-180 opacity-0 scale-50' : 'rotate-0 opacity-100 scale-100'
                }`}
              />
              <X
                size={18}
                className={`absolute transition-all duration-500 ease-out ${
                  mobileMenuOpen ? 'rotate-0 opacity-100 scale-100' : '-rotate-180 opacity-0 scale-50'
                }`}
              />
            </span>
          </button>
        </div>
      </header>

      <div
        className={`lg:hidden absolute top-[72px] left-0 right-0 z-40 bg-gray-900/95 backdrop-blur-lg border-t border-b border-gray-800 shadow-2xl transition-all duration-500 ease-out ${
          mobileMenuOpen
            ? 'translate-y-0 opacity-100'
            : '-translate-y-4 opacity-0 pointer-events-none'
        }`}
      >
        <div className="px-4 py-4 flex flex-col gap-1">
          {NAV_ITEMS.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onToggleMobileMenu();
                onOpenModal(item.modal);
              }}
              className={`w-full text-left py-3 px-3 rounded-lg text-sm text-white hover:bg-gray-800/50 transition-all duration-300 cursor-pointer ${
                mobileMenuOpen ? 'translate-x-0 opacity-100' : '-translate-x-4 opacity-0'
              }`}
              style={{ transitionDelay: `${idx * 50}ms` }}
            >
              {item.label}
            </button>
          ))}

          <div className="sm:hidden mt-3 pt-3 border-t border-gray-800 flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                onToggleMobileMenu();
                onOpenModal('search');
              }}
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-full liquid-glass px-4 py-2.5 text-sm text-white cursor-pointer"
            >
              <Search size={16} />
              <span>Search files</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

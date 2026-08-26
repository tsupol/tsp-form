import { ArrowRightFromLine } from 'lucide-react';
import { MobileHeader } from '../components/MobileHeader';

/**
 * The mobile title bar every example page wears.
 *
 * SideMenu's own mobile toggle is `position: fixed` at the top-left with
 * nothing reserving space for it, so on a phone it lands on the page's first
 * line and covers the title — "Solid" reading as "lid". Mounting a
 * `MobileHeader` sets `body[data-mobile-header]`, which hides that floating
 * button, and this header hosts the toggle instead.
 *
 * It renders inside the page's existing `page-content` rather than wrapping it:
 * pages carry their own width caps and grid wrappers there, and swallowing that
 * div would mean rewriting all of them.
 *
 * Desktop keeps the page's own `heading-1` and never shows this bar — the side
 * menu is already open there, so there is no toggle to host.
 */
export const ExamplePageHeader = ({ title }: { title: string }) => (
  <MobileHeader className="md:hidden -mx-4 -mt-4 mb-2 px-0">
    {/* The slot centres its child and takes no width of its own — a width class
        here as well as on the button nests two boxes and pushes the glyph off
        the header's centreline. */}
    <div className="mobile-header-start">
      <button
        type="button"
        className="flex items-center justify-center w-nav h-nav cursor-pointer hover:bg-surface-hover transition-colors bg-transparent border-none text-current"
        aria-label="Open menu"
        onClick={() => window.dispatchEvent(new CustomEvent('sidemenu:open'))}
      >
        <ArrowRightFromLine size={18} />
      </button>
    </div>
    <div className="mobile-header-title mobile-header-title-truncate">{title}</div>
    {/* Balances the start slot so the title stays centred. */}
    <div className="mobile-header-end w-12" />
  </MobileHeader>
);

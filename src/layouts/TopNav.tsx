import React from "react";
import { Menu, Search } from "lucide-react";
import { Button } from "components/ui/button";
import ThemeToggle from "components/ThemeToggle";

interface TopNavProps {
  onSearch: () => void;
  onMenuClick: () => void;
  menuButtonRef?: React.RefObject<HTMLButtonElement>;
}

const TopNav: React.FC<TopNavProps> = ({ onSearch, onMenuClick, menuButtonRef }) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-border bg-surface/80 px-4 py-3 backdrop-blur-md md:px-6">
      <Button
        ref={menuButtonRef}
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuClick}
        aria-label="Open menu"
      >
        <Menu className="h-5 w-5" />
      </Button>
      <div className="flex-1" />
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          onClick={onSearch}
          aria-label="Search transactions"
          title="Search transactions"
        >
          <Search className="h-4 w-4" />
        </Button>
        <ThemeToggle />
      </div>
    </header>
  );
};

export default TopNav;

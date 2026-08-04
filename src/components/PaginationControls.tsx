import React from "react";
import {
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  MoreHorizontal,
} from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "lib/utils";

interface PaginationControlsProps {
  totalItems: number;
  currentPage: number;
  limit: number;
  onPageChange: (page: number) => void;
}

const PaginationControls: React.FC<PaginationControlsProps> = ({
  totalItems,
  currentPage,
  limit,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      onPageChange(page);
    }
  };

  // Set a range for visible pages
  const pageRange = 3;
  let startPage = Math.max(currentPage - pageRange, 1);
  let endPage = Math.min(currentPage + pageRange, totalPages);

  // If we're close to the beginning, adjust the range to show more pages at the end
  if (currentPage <= pageRange) {
    endPage = Math.min(pageRange * 2, totalPages);
  }

  // If we're close to the end, adjust the range to show more pages at the start
  if (currentPage >= totalPages - pageRange) {
    startPage = Math.max(totalPages - pageRange * 2, 1);
  }

  const navButtonClass = "h-9 w-9";

  return (
    <nav
      aria-label="Transaction list pagination"
      className="flex items-center gap-1"
    >
      <Button
        variant="outline"
        size="icon"
        className={navButtonClass}
        onClick={() => handlePageChange(1)}
        aria-label="Go to first page"
        disabled={currentPage === 1}
      >
        <ChevronsLeft className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className={navButtonClass}
        onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
        aria-label="Go to previous page"
        disabled={currentPage === 1}
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>

      {startPage > 1 && (
        <>
          <Button
            variant="outline"
            size="icon"
            className={navButtonClass}
            onClick={() => handlePageChange(1)}
          >
            1
          </Button>
          <span className="flex h-9 w-9 items-center justify-center text-muted">
            <MoreHorizontal className="h-4 w-4" />
          </span>
        </>
      )}

      {Array.from(
        { length: endPage - startPage + 1 },
        (_, index) => startPage + index
      ).map((page) => (
        <Button
          key={page}
          variant={page === currentPage ? "default" : "outline"}
          size="icon"
          className={cn(navButtonClass)}
          onClick={() => handlePageChange(page)}
          aria-current={page === currentPage ? "page" : undefined}
        >
          {page}
        </Button>
      ))}

      {endPage < totalPages && (
        <>
          <span className="flex h-9 w-9 items-center justify-center text-muted">
            <MoreHorizontal className="h-4 w-4" />
          </span>
          <Button
            variant="outline"
            size="icon"
            className={navButtonClass}
            onClick={() => handlePageChange(totalPages)}
          >
            {totalPages}
          </Button>
        </>
      )}

      <Button
        variant="outline"
        size="icon"
        className={navButtonClass}
        onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
        aria-label="Go to next page"
        disabled={currentPage === totalPages}
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className={navButtonClass}
        onClick={() => handlePageChange(totalPages)}
        aria-label="Go to last page"
        disabled={currentPage === totalPages}
      >
        <ChevronsRight className="h-4 w-4" />
      </Button>
    </nav>
  );
};

export default PaginationControls;

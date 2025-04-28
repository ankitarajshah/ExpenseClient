import React from "react";
import Pagination from "react-bootstrap/Pagination";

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

  return (
    <Pagination>
      <Pagination.First onClick={() => handlePageChange(1)} />
      <Pagination.Prev
        onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
      />

      {/* Render pages dynamically based on the current page and total pages */}
      {startPage > 1 && (
        <>
          <Pagination.Item onClick={() => handlePageChange(1)}>1</Pagination.Item>
          <Pagination.Ellipsis />
        </>
      )}

      {Array.from({ length: endPage - startPage + 1 }, (_, index) => startPage + index).map(
        (page) => (
          <Pagination.Item
            key={page}
            active={page === currentPage}
            onClick={() => handlePageChange(page)}
          >
            {page}
          </Pagination.Item>
        )
      )}

      {endPage < totalPages && (
        <>
          <Pagination.Ellipsis />
          {/* Ensure that the last page is only shown once */}
          <Pagination.Item onClick={() => handlePageChange(totalPages)}>
            {totalPages}
          </Pagination.Item>
        </>
      )}

      <Pagination.Next
        onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
      />
      <Pagination.Last onClick={() => handlePageChange(totalPages)} />
    </Pagination>
  );
};

export default PaginationControls;

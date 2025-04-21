// import React from "react";
// import { Button } from "react-bootstrap";

// interface PaginationControlsProps {
//   totalItems: number;
//   currentPage: number;
//   limit: number;
//   onPageChange: (page: number) => void;
// }

// const PaginationControls: React.FC<PaginationControlsProps> = ({
//   totalItems,
//   currentPage,
//   limit,
//   onPageChange,
// }) => {
//   const totalPages = Math.max(1, Math.ceil(totalItems / limit));

//   const handlePreviousPage = () => {
//     if (currentPage > 1) {
//       onPageChange(currentPage - 1);
//     }
//   };

//   const handleNextPage = () => {
//     if (currentPage < totalPages) {
//       onPageChange(currentPage + 1);
//     }
//   };

//   return totalItems > 0 ? (
//     <nav aria-label="Pagination navigation">
//       <div className="d-flex justify-content-end mt-4 align-items-center">
//         {/* Hide Previous button if on first page */}
//         {currentPage > 1 && (
//           <Button
//             variant="primary"
//             onClick={handlePreviousPage}
//             aria-label="Previous page"
//           >
//             Previous
//           </Button>
//         )}

//         <span className="mx-3 no-of-page">
//           Page {currentPage} of {totalPages}
//         </span>

//         {/* Hide Next button if on last page */}
//         {currentPage < totalPages && (
//           <Button
//             variant="primary"
//             onClick={handleNextPage}
//             aria-label="Next page"
//           >
//             Next
//           </Button>
//         )}
//       </div>
//     </nav>
//   ) : null; // Hide pagination if no items
// };

// export default PaginationControls;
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

  return (
    <Pagination>
      <Pagination.First onClick={() => handlePageChange(1)} />
      <Pagination.Prev
        onClick={() => handlePageChange(Math.max(currentPage - 1, 1))}
      />

      {/* Display page items based on the total pages */}
      {Array.from({ length: totalPages }, (_, index) => index + 1).map(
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

      <Pagination.Ellipsis />
      <Pagination.Item onClick={() => handlePageChange(totalPages)}>
        {totalPages}
      </Pagination.Item>

      <Pagination.Next
        onClick={() => handlePageChange(Math.min(currentPage + 1, totalPages))}
      />
      <Pagination.Last onClick={() => handlePageChange(totalPages)} />
    </Pagination>
  );
};

export default PaginationControls;

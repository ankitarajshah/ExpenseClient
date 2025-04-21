import React, { useState } from "react";
import { Table, Button, Alert, Spinner } from "react-bootstrap";
import moment from "moment";
import PaginationControls from "../components/PaginationControls";
import Modal from "react-bootstrap/Modal";
import { OverlayTrigger, Tooltip } from "react-bootstrap";

type Category = {
  id: string;
  name: string;
  parentId: string;
  parent?: {
    id: string;
    name: string;
  };
};
type Account = {
  id: string;
  name: string;
  accNumber: string;
};
type Person = {
  id: string;
  name: string;
  personId: string;
};
type Transaction = {
  id: string;
  title: string;
  amount: number | null;
  categoryId: string[];
  date: string;
  transactionType: string | null;
  tags: string[];
  accountId: string;
  personId: string;
  status?: "pending" | "completed" | "later" | "all";
  category?: Category;
  account?: Account;
  person?: Person;
};

interface TransactionListProps {
  status: string;
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  onEdit: (id: string) => void;
  currentPage: number;
  limit: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  showPagination: boolean;
  onHandleLater: (id: string) => void;
}

const TransactionList: React.FC<TransactionListProps> = ({
  status,
  transactions,
  loading,
  error,
  onEdit,
  currentPage,
  limit,
  totalItems,
  onPageChange,
  showPagination,
  onHandleLater,
}) => {
  const [show, setShow] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const handleClose = () => {
    setShow(false);
    setSelectedTransaction(null);
  };
  const handleShow = (transactions: Transaction) => {
    setShow(true);
    setSelectedTransaction(transactions);
  };

  if (loading) {
    return (
      <div className="text-center">
        <Spinner animation="border" />
        <p>Loading transactions...</p>
      </div>
    );
  }

  if (error) {
    return <Alert variant="danger">{error}</Alert>;
  }
  console.log({ transactions });
  const filteredTransactions =
    status === "all"
      ? transactions
      : transactions.filter((transaction) => transaction.status === status);
  console.log({ filteredTransactions });
  return (
    <div className="container mt-md-4 mt-0 transaction-table-section">
      {filteredTransactions.length === 0 ? (
        <Alert variant="info">No transactions found.</Alert>
      ) : (
        <Table className="table table-striped transaction-table">
          <thead>
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Title</th>
              <th scope="col">Status</th>

              <th scope="col" className="text-end">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((transaction) => (
              <tr key={transaction.id}>
                <td data-label="Date">
                  {moment(transaction.date).format("DD/MM/YYYY")}
                </td>
                <td data-label="Title">{transaction.title}</td>
                <td data-label="Status">
                  {status === "all" ? (
                    <span
                      className={`status-badge ${
                        transaction.status === "pending"
                          ? "status-pending"
                          : transaction.status === "completed"
                          ? "status-completed"
                          : "status-later"
                      }`}
                      style={{ textTransform: "capitalize" }}
                    >
                      {transaction.status}
                    </span>
                  ) : (
                    <span style={{ textTransform: "capitalize" }}>
                      {transaction.status}
                    </span>
                  )}
                </td>

                {transaction.status !== "completed" && (
                  <>
                    <td
                      data-label="Action"
                      className="text-end d-flex gap-1 justify-content-between  justify-content-md-end"
                    >
                      <div>
                        {(transaction.status === "pending" ||
                          transaction.status === "later") && (
                          <OverlayTrigger
                            placement="top"
                            overlay={
                              <Tooltip id={`tooltip-edit-${transaction.id}`}>
                                Edit
                              </Tooltip>
                            }
                          >
                            <Button
                              variant="outline-primary"
                              onClick={() => onEdit(transaction.id)}
                              className="border-0 p-md-2 p-0"
                            >
                              <i className="fa fa-edit"></i>
                            </Button>
                          </OverlayTrigger>
                        )}
                        {transaction.status !== "later" && (
                          <OverlayTrigger
                            placement="top"
                            overlay={
                              <Tooltip id={`tooltip-later-${transaction.id}`}>
                                Handle later
                              </Tooltip>
                            }
                          >
                            <Button
                              variant="outline-primary"
                              onClick={() => onHandleLater(transaction.id)}
                              className="ms-2 border-0 p-md-2 p-0"
                            >
                              <i className="fa fa-clock"></i>
                            </Button>
                          </OverlayTrigger>
                        )}
                      </div>
                    </td>
                  </>
                )}

                {transaction.status === "completed" && (
                  <td className="text-end" data-label="Action">
                    <OverlayTrigger
                      placement="top"
                      overlay={
                        <Tooltip id={`tooltip-view-${transaction.id}`}>
                          View Details
                        </Tooltip>
                      }
                    >
                      <Button
                        variant="outline-primary"
                        className="border-0"
                        onClick={() => handleShow(transaction)}
                      >
                        <i className="fa fa-eye"></i>
                      </Button>
                    </OverlayTrigger>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      {showPagination && totalItems > limit && (
        <div className="d-flex justify-content-center mt-3">
          <PaginationControls
            totalItems={totalItems}
            currentPage={currentPage}
            limit={limit}
            onPageChange={onPageChange}
          />
        </div>
      )}
      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Transaction </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedTransaction && (
            <>
              <table cellPadding={"5"} className="transction-table">
                <tr>
                  <td data-label="Title">Title:</td>
                  <td>
                    {" "}
                    <span>{selectedTransaction.title}</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Amount: </strong>
                  </td>
                  <td>
                    {" "}
                    <span>
                      {selectedTransaction.amount
                        ? selectedTransaction.amount
                        : "N/A"}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Category: </strong>
                  </td>
                  <td>
                    <span>{selectedTransaction.category?.name}</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    {" "}
                    <strong>Category Parent: </strong>
                  </td>
                  <td>
                    {" "}
                    <span>{selectedTransaction.category?.parent?.name}</span>
                  </td>
                </tr>
                <tr>
                  <td>
                    {" "}
                    <strong>Date: </strong>
                  </td>
                  <td>
                    {" "}
                    {moment(selectedTransaction.date).format("DD/MM/YYYY")}
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Transaction Type: </strong>
                  </td>
                  <td>
                    {selectedTransaction.transactionType
                      ? selectedTransaction.transactionType
                      : "N/A"}
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Account Name: </strong>
                  </td>
                  <td>
                    <span>
                      {selectedTransaction.account?.name
                        ? selectedTransaction.account?.name
                        : "N/A"}
                    </span>
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Person Name: </strong>
                  </td>
                  <td>
                    {" "}
                    {selectedTransaction.person?.name
                      ? selectedTransaction.person?.name
                      : "N/A"}
                  </td>
                </tr>
              </table>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
          {/* <Button variant="primary" onClick={handleClose}>
            Save Changes
          </Button> */}
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default TransactionList;

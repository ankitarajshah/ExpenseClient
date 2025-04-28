import React from "react";
import { NavLink } from "react-router-dom";
import { Dropdown, DropdownButton } from "react-bootstrap";
import ThemeToggle from "../components/ThemeToggle";
interface NavbarProps {
  onSearch: React.MouseEventHandler<HTMLButtonElement>; // More specific type
}

const Navbar: React.FC<NavbarProps> = ({ onSearch }) => {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light sticky-top ">
      <div className="container-fluid">
        {/* Brand Logo */}
        <NavLink to="/all" className="navbar-brand">
          DailyExp
        </NavLink>

        {/* Navbar Toggle Button */}
        {/* <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarNav"
          aria-controls="navbarNav"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button> */}

        {/* Navbar Links */}
        <div className="" id="navbarNav">
          <ul className="d-flex flex-wrap gap-2 p-0 align-items-center w-100">
            <li className="nav-item list-unstyled">
              <NavLink to="/all" className="btn btn-primary">
                All Transactions
              </NavLink>
            </li>
            <li className="nav-item list-unstyled">
              <DropdownButton
                id="dropdown-basic-button"
                title="Add"
                variant="outline-primary"
                align="end"
              >
                <Dropdown.Item as={NavLink} to="/transaction-form">
                  Add Transaction
                </Dropdown.Item>
                <Dropdown.Item as={NavLink} to="/bulkInsert">
                  Bulk Insert
                </Dropdown.Item>
              </DropdownButton>
            </li>
            <li className="list-unstyled">{/* <ThemeToggle /> */}</li>
            <li className="list-unstyled">
              {/* Search Button */}
              <button
                className="btn btn-outline-primary"
                onClick={onSearch}
                aria-label="Search transactions"
                title="Search Transactions"
              >
                <i className="fa fa-search" aria-hidden="true"></i>
              </button>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

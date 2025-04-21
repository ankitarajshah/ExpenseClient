import React from "react";
import { NavLink } from "react-router-dom";
import { Dropdown, DropdownButton } from "react-bootstrap";
import ThemeToggle from "../components/ThemeToggle";
interface NavbarProps {
  onSearch: React.MouseEventHandler<HTMLButtonElement>; // More specific type
}

const Navbar: React.FC<NavbarProps> = ({ onSearch }) => {
  return (
    <nav className="navbar navbar-expand-lg navbar-light bg-light sticky-top">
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
        <div className="collapse navbar-collapse" id="navbarNav">
          <ul className="navbar-nav ms-auto">
            <li className="nav-item">
              <NavLink to="/all" className="btn btn-primary me-2">
                All Transactions
              </NavLink>
            </li>
            <li className="nav-item">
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
            <li>{/* <ThemeToggle /> */}</li>
          </ul>
        </div>

        {/* Search Button */}
        <button
          className="btn btn-outline-primary ms-2"
          onClick={onSearch}
          aria-label="Search transactions"
          title="Search Transactions"
        >
          <i className="fa fa-search" aria-hidden="true"></i>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;

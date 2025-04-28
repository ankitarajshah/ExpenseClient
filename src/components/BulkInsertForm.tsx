import axios from "axios";
import React, { useState } from "react";
import { Form, Button, Spinner, Alert } from "react-bootstrap";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import moment from "moment";

type BulkFormData = {
  title: string;
  date: string;
  status: string;
  amount: number | null;
};
type TabNames = "pending" | "completed" | "later";
type BulkInsertFormProps = {
  fetchTransactions: (
    tab: TabNames,
    page: number,
    searchQuery: string
  ) => Promise<void>;
  pagination: {
    pending: { currentPage: number; limit: number; totalItems: number };
    completed: { currentPage: number; limit: number; totalItems: number };
    later: { currentPage: number; limit: number; totalItems: number };
  };
  onSuccess: () => void;
};
const BulkInsertForm: React.FC<BulkInsertFormProps> = ({
  fetchTransactions,
  pagination,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<BulkFormData>({
    title: "",
    date: "",
    status: "",
    amount: null,
  });
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleBulkInsert = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedDate = formData.date;

    if (!validateDate(selectedDate)) {
      console.error("Invalid date selected:", selectedDate);
      setErrorMessage("Please select a valid date.");
      return;
    }

    const today = moment().startOf("day");
    const selectedMomentDate = moment(selectedDate, "YYYY-MM-DD");

    if (selectedMomentDate.isAfter(today)) {
      console.error("Selected date is in the future:", selectedDate);
      setErrorMessage(
        "Future dates are not allowed. Please select a valid date."
      );
      return;
    }
    const selectedMonth = selectedDate.split("-")[1];
    const selectedYear = selectedDate.split("-")[0];

    const entries = formData.title.split("\n");

    const transactions = processBulkEntries(
      entries,
      selectedMonth,
      selectedYear
    );
    const skippedEntries = entries.length - transactions.length;

    if (transactions.length === 0) {
      console.warn("No valid transactions found.");

      return;
    }

    if (skippedEntries > 0) {
      console.warn(
        `${skippedEntries} entries were skipped due to invalid data.`
      );
    }

    try {
      const response = await axios.post(
        "http://localhost:8000/api/transactions/bulk",
        { transactions }
      );

      setFormData({
        title: "",
        date: "",
        status: "",
        amount: null,
      });
      toast.success("Bulk insert successful!");
      fetchTransactions("pending", pagination.pending.currentPage, "");
      onSuccess();
    } catch (error) {
      console.error("Bulk insert failed:", error);
      toast.error("Bulk insert failed. Please try again.");
    }
  };

  const validateDate = (date: string) => {
    if (!date) {
      setErrorMessage("Date is required.");
      return false;
    }
    const isValid = moment(date, "YYYY-MM-DD", true).isValid();

    return isValid;
  };

  const isValidDate = (day: number, month: number, year: number): boolean => {
    const date = new Date(year, month - 1, day);
    const isValid =
      date.getDate() === day &&
      date.getMonth() === month - 1 &&
      date.getFullYear() === year;

    return isValid;
  };

  const processBulkEntries = (
    entries: string[],
    selectedMonth: string,
    selectedYear: string
  ) => {
    const validTransactions = [];
    let lastValidDate = "";
    const skippedEntries = [];

    const dateRegex = /(\d{1,2})(st|nd|rd|th)/;

    for (let entry of entries) {
      const trimmedEntry = entry.trim();

      if (!trimmedEntry || trimmedEntry.toLowerCase().includes("nothing")) {
        skippedEntries.push(trimmedEntry);
        continue;
      }

      const dateMatch = trimmedEntry.match(dateRegex);

      if (dateMatch) {
        lastValidDate = dateMatch[0];
      } else if (!lastValidDate) {
        skippedEntries.push(trimmedEntry);

        continue;
      }

      const formattedDate = formatDate(
        lastValidDate,
        selectedMonth,
        selectedYear
      );

      const today = moment().startOf("day");
      const selectedMomentDate = moment(formattedDate, "YYYY-MM-DD");

      if (selectedMomentDate.isAfter(today)) {
        toast.error(`Skipping entry due to future date: ${trimmedEntry}`);
        skippedEntries.push(trimmedEntry);
        continue;
      }

      const title = extractTitle(trimmedEntry, lastValidDate);

      if (formattedDate && title) {
        validTransactions.push({
          date: formattedDate,
          title,
          status: "pending",
          amount: null,
        });
      } else {
        skippedEntries.push(trimmedEntry);
      }
    }
    if (validTransactions.length === 0) {
      toast.error("No valid entries found.");
    } else if (skippedEntries.length > 0) {
      // toast.error(`${skippedEntries.length} entries were skipped.`);
    }

    console.warn("Skipped entries:", skippedEntries);
    return validTransactions;
  };

  const formatDate = (
    inputDate: string,
    selectedMonth: string,
    selectedYear: string
  ) => {
    const regex = /^(\d{1,2})(st|nd|rd|th)?$/;
    const match = inputDate.trim().match(regex);

    if (match) {
      const day = parseInt(match[1], 10);
      const month = parseInt(selectedMonth, 10);
      const year = parseInt(selectedYear, 10);

      const formatted = isValidDate(day, month, year);
      if (formatted) {
        const formattedDate = `${year}-${month
          .toString()
          .padStart(2, "0")}-${day.toString().padStart(2, "0")}`;

        return formattedDate;
      }
    }
    console.error("Invalid date in formatDate function:", inputDate);
    return "";
  };

  const extractTitle = (entry: string, dateMatch: string): string => {
    if (!dateMatch) {
      return entry;
    }

    if (entry.trim() === dateMatch.trim()) {
      return entry;
    }

    const dateIndex = entry.indexOf(dateMatch);

    if (dateIndex === -1) {
      return entry;
    }

    const titleStartIndex = dateIndex + dateMatch.length;

    let adjustedStartIndex = titleStartIndex;

    while (
      entry[adjustedStartIndex] === " " ||
      entry[adjustedStartIndex] === ":"
    ) {
      adjustedStartIndex += 1;
    }

    const title = entry.substring(adjustedStartIndex).trim();

    if (!title || /^[\W_]+$/.test(title)) {
      console.error("Skipping entry with invalid or empty title:", entry);
      return "";
    }

    return title;
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === "date") {
      const isValidDate = moment(value, "YYYY-MM-DD", true).isValid();
      if (!isValidDate) {
        console.error("Invalid date:", value);
        setFormData((prevData) => ({
          ...prevData,
          [name]: "",
        }));
        return;
      }
    }

    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  return (
    <div className="container mt-4">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-6">
          <Form onSubmit={handleBulkInsert} className="p-md-2 p-0">
            {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}
            <fieldset className="transaction-box position-relative mb-4">
              <legend className="transaction-title">Bulk Insert</legend>
              <div className="">
                <div className="">
                  <Form.Group controlId="formDate" className="mb-3">
                    <Form.Label>Date:</Form.Label>
                    <Form.Control
                      type="date"
                      name="date"
                      placeholder="Select date"
                      size="sm"
                      min={"2000-01-01"}
                      max={new Date().toISOString().split("T")[0]}
                      value={formData.date}
                      onChange={handleChange}
                    />
                  </Form.Group>
                </div>
                <div className="">
                  <Form.Group controlId="formTitle" className="mb-3">
                    <Form.Label>Bulk Entries:</Form.Label>
                    <textarea
                      className="form-control"
                      value={formData.title}
                      placeholder="Enter Bulk entries"
                      onChange={handleChange}
                      style={{
                        width: "100%", // Full width of the container
                        height: "300px", // Adjust the height
                        resize: "both", // Allow resizing the textarea manually
                      }}
                      name="title"
                    ></textarea>
                  </Form.Group>
                </div>
              </div>
              <div className="transaction-btn d-flex align-items-center gap-2 justify-content-center">
                <div className="">
                  <button
                    className="btn btn-outline-primary d-block mx-auto "
                    type="submit"
                  >
                    Bulk Insert
                  </button>
                </div>
                <div className="">
                  <button
                    className="btn btn-outline-primary d-block mx-auto px-4"
                    onClick={() => {
                      onSuccess();
                    }}
                  >
                    Back
                  </button>
                </div>
              </div>
            </fieldset>
          </Form>
        </div>
      </div>
    </div>
  );
};

export default BulkInsertForm;
